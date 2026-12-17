
// ---------- the CEO Dashboard button in LightningStep's top bar ----------
// Sits in the empty middle of LightningStep's dark top bar (#header-middle), on every page. The main part opens the
// dashboard in its own tab (the same tab each time); the small arrow opens a menu that jumps straight to one view.
function launcher() {
  if (!document.querySelector('meta[name="csrf-token"]') || /^\/(auth|login|password|session|logout)/i.test(location.pathname)) return;
  let tries = 0;
  const place = () => {
    if (document.getElementById('ceo-launch')) return;
    const mid = document.getElementById('header-middle');
    if (!mid && ++tries < 6) { setTimeout(place, 800); return; }
    const css = document.createElement('style');
    css.textContent = '#ceo-launch{display:inline-flex;align-items:stretch;margin:0 12px;position:relative;font:600 16px/22px system-ui,"Segoe UI",sans-serif;vertical-align:middle}' +
      '#ceo-launch a.main,#ceo-launch button.more{background:#1D4ED8;color:#fff;border:2px solid rgba(255,255,255,.55);display:inline-flex;align-items:center;gap:8px;cursor:pointer;text-decoration:none;white-space:nowrap}' +
      '#ceo-launch a.main{border-radius:22px 0 0 22px;padding:6px 14px 6px 18px;border-right-width:1px}#ceo-launch button.more{border-radius:0 22px 22px 0;padding:6px 12px;border-left-width:1px;font:inherit}' +
      '#ceo-launch a.main:hover,#ceo-launch button.more:hover{background:#1E40AF;color:#fff}#ceo-launch a.main:focus-visible,#ceo-launch button.more:focus-visible{outline:3px solid #C7D2FE;outline-offset:2px}' +
      '#ceo-menu{position:absolute;top:calc(100% + 8px);left:0;min-width:260px;background:#fff;border:1px solid #D1D5DB;border-radius:10px;box-shadow:0 10px 30px rgba(16,24,40,.2);padding:6px;z-index:2147483000;display:none}' +
      '#ceo-menu.open{display:block}#ceo-menu a{display:block;padding:10px 12px;border-radius:6px;color:#111827;text-decoration:none;font:500 15px/20px system-ui,"Segoe UI",sans-serif}#ceo-menu a:hover,#ceo-menu a:focus{background:#EEF2FF;color:#1D4ED8;outline:none}#ceo-menu a.first{color:#1D4ED8;font-weight:600}' +
      '#ceo-launch.float{position:fixed;right:18px;bottom:18px;z-index:2147483000}#ceo-launch.float #ceo-menu{top:auto;bottom:calc(100% + 8px);left:auto;right:0}' +
      '@media print{#ceo-launch{display:none!important}}';
    document.head.appendChild(css);
    const wrap = document.createElement('span'); wrap.id = 'ceo-launch';
    const icon = '<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M3 15V9M7.5 15V5M12 15v-4M16 15V3" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>';
    const main = document.createElement('a'); main.className = 'main'; main.href = DASH_URL + '#ceo/home'; main.target = TAB_NAME; main.rel = 'opener'; main.innerHTML = icon + '<span>CEO Dashboard</span>'; main.title = 'Open the CEO Dashboard in its own tab';
    const more = document.createElement('button'); more.type = 'button'; more.className = 'more'; more.setAttribute('aria-haspopup', 'true'); more.setAttribute('aria-expanded', 'false'); more.setAttribute('aria-label', 'CEO Dashboard: jump to a view');
    more.innerHTML = '<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 4.5l3 3 3-3" stroke="#fff" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg>';
    const menu = document.createElement('div'); menu.id = 'ceo-menu'; menu.setAttribute('role', 'menu');
    [['Open the dashboard', 'home?p=month', 'first'], ['Today’s check-in', 'today'], ['Yesterday’s attendance', 'attendance?p=yesterday'], ['This month’s attendance', 'attendance?p=month'], ['Last month’s attendance', 'attendance?p=last'], ['Census and stays', 'census'], ['Money and follow-through', 'money'], ['Board summary', 'board'], ['Build a report', 'report']].forEach(([label, h, cls]) => {
      const a = document.createElement('a'); a.href = DASH_URL + '#ceo/' + h; a.target = TAB_NAME; a.rel = 'opener'; a.setAttribute('role', 'menuitem'); a.textContent = label; if (cls) a.className = cls;
      a.addEventListener('click', () => close()); menu.appendChild(a);
    });
    const close = () => { menu.classList.remove('open'); more.setAttribute('aria-expanded', 'false'); };
    more.addEventListener('click', e => { e.stopPropagation(); const open = !menu.classList.contains('open'); menu.classList.toggle('open', open); more.setAttribute('aria-expanded', String(open)); if (open) { const f = menu.querySelector('a'); if (f) f.focus(); } });
    document.addEventListener('click', e => { if (!wrap.contains(e.target)) close(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && menu.classList.contains('open')) { close(); more.focus(); } });
    wrap.append(main, more, menu);
    if (mid) mid.appendChild(wrap); else { wrap.classList.add('float'); document.body.appendChild(wrap); }
  };
  setTimeout(place, 900);
}
