// ---------- Requests (0.9.0, web app, Mendy only) ----------
// Every request sent with the "Request a feature or report a problem" button is an email in Mendy's Outlook. This page
// reads them back from his mailbox through the web app's server (his own Microsoft permission): her words, the voice
// memo and its text, the pictures, the picture of the page, and the visit's activity.
const rqWhen = iso => { const d = new Date(iso); return isNaN(d) ? '' : shortDate(d) + ', ' + time12(d); };
const rqFile = f => '/api/feedback/file?mid=' + encodeURIComponent(f.mid) + '&aid=' + encodeURIComponent(f.aid);
RENDER.requests = async box => {
  box.append($$('h1', {}, 'Requests'), $$('p', { cls: 'sub', text: 'Feature requests and problem reports sent from the dashboard. Each one is also an email in your Outlook.' }));
  const j = await webJson(await webFetch('/api/feedback/list', { headers: JH }));
  const items = j.items || [];
  if (!items.length) { box.append($$('section', { cls: 'card' }, $$('p', { text: 'No requests yet. When someone sends one, it shows here and in your email.' }))); return; }
  const list = $$('div', { cls: 'rq-list', role: 'list' });
  const detail = $$('section', { cls: 'card mt rq-detail', 'aria-live': 'polite' });
  const open = async (it, btn) => {
    list.querySelectorAll('.rq-row').forEach(b => b.setAttribute('aria-current', String(b === btn)));
    detail.innerHTML = ''; detail.append(loadingBox('Opening the request…'));
    try {
      const d = await webJson(await webFetch('/api/feedback/item?rid=' + encodeURIComponent(it.rid), { headers: JH }));
      paintDetail(detail, d);
      if (window.matchMedia('(max-width:760px)').matches) detail.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (e) { detail.innerHTML = ''; detail.append($$('div', { cls: 'banner', text: 'That request didn’t open: ' + ((e && e.message) || e) })); if (e && e.signedOut) throw e; }
  };
  items.forEach(it => {
    const btn = $$('button', { type: 'button', cls: 'rq-row', role: 'listitem', onclick: () => open(it, btn) },
      $$('span', { cls: 'rq-k' }, status(it.kind === 'problem' ? 'need' : 'ok', it.kind === 'problem' ? 'Problem' : 'Feature')),
      $$('span', { cls: 'rq-w' }, $$('div', { cls: 'rq-s', text: it.title || '(no words, see the files)' }),
        $$('div', { cls: 'rq-m', text: [it.from, rqWhen(it.received), it.parts > 1 ? it.parts + ' emails' : '', it.isRead === false ? 'not read in Outlook yet' : ''].filter(Boolean).join(' · ') })));
    list.append(btn);
  });
  box.append($$('section', { cls: 'card' }, $$('h2', { text: items.length + ' ' + pl(items.length, 'request', 'requests') + ', newest first', style: 'margin-bottom:10px' }), list), detail);
  detail.append($$('p', { cls: 'fb-hint', text: 'Pick a request to see everything that came with it.' }));
  box.append(foot('From your Outlook (emails titled “[CEO Dashboard request]”). Only you can see this page.'));
};
function paintDetail(box, d) {
  box.innerHTML = '';
  const r = d.request || {}, files = d.files || [];
  // A picture opens full size on top of this page: a new tab would leave the home-screen app for Safari, which has its own
  // sign-in.
  const pic = f => $$('button', { type: 'button', cls: 'rq-pic', 'aria-label': 'Open ' + f.name + ' full size', onclick: () => rqViewer(rqFile(f), f.name) }, $$('img', { src: rqFile(f), alt: f.name, loading: 'lazy' }));
  box.append($$('h2', {}, status(r.kind === 'problem' ? 'need' : 'ok', r.kind === 'problem' ? 'Problem' : 'Feature'), ' ', r.from || ''),
    $$('p', { cls: 'fb-hint', text: [rqWhen(r.sentAt), r.session && r.session.page ? 'on ' + r.session.page.replace(/^#ceo\/?/, '') : '', r.app ? 'web app ' + r.app.version + ', dashboard ' + r.app.dashboard : ''].filter(Boolean).join(' · ') }));
  (d.webLinks || []).forEach((u, i) => box.append($$('a', { cls: 'btn small', href: u, target: '_blank', rel: 'noopener', style: 'margin-right:8px' }, d.webLinks.length > 1 ? 'Open email ' + (i + 1) + ' in Outlook' : 'Open in Outlook', svgIcon(ICON.ext, 14))));
  if (r.text) box.append($$('h3', { text: 'In their words' }), $$('div', { cls: 'rq-quote', text: r.text }));
  const audio = files.find(f => /^audio\//.test(f.type));
  if (r.audioSeconds || audio) {
    box.append($$('h3', { text: 'Voice memo' + (r.audioSeconds ? ' (' + fbClock(r.audioSeconds) + ')' : '') }));
    // Loaded as a blob, not straight from the address: Safari plays a recording only from a server that answers in
    // byte ranges, and a blob plays everywhere.
    if (audio) {
      const el = $$('audio', { controls: '', preload: 'none' }), note = $$('p', { cls: 'fb-hint', text: 'Loading the recording…' });
      box.append(el, note);
      webFetch(rqFile(audio), {}).then(x => x.blob()).then(b => { el.src = URL.createObjectURL(b); note.remove(); })
        .catch(e => { note.textContent = 'The recording didn’t load: ' + ((e && e.message) || 'try again') + '. It’s also attached to the email.'; });
    }
    else box.append($$('p', { cls: 'fb-hint', text: 'The recording didn’t fit in the email; the words are below.' }));
    box.append(r.transcript ? $$('div', { cls: 'rq-quote', text: r.transcript }) : $$('p', { cls: 'fb-hint', text: r.transcriptProblem || 'No text for this recording.' }));
  }
  const pics = files.filter(f => /^image\//.test(f.type) && !/^page\.(jpg|png)$/.test(f.name)), page = files.find(f => /^page\.(jpg|png)$/.test(f.name));
  if (pics.length) box.append($$('h3', { text: 'Pictures they added' }), $$('div', { cls: 'rq-pics' }, pics.map(pic)));
  if (page) box.append($$('h3', { text: 'Picture of the page' }), $$('div', { cls: 'rq-pics' }, pic(page)));
  if ((r.notAttached || []).length) box.append($$('p', { cls: 'fb-hint', text: 'Not in the emails (too big): ' + r.notAttached.join(', ') + '.' }));
  const s = r.session || {}, dev = s.device || {};
  const when = t => { const x = new Date(t); return isNaN(x) ? '' : time12(x) + ':' + pad2(x.getSeconds()); };
  box.append($$('h3', { text: 'The visit' }),
    $$('p', { cls: 'fb-hint', text: [dev.touch ? 'Phone or tablet' : 'Computer', dev.standalone ? 'home-screen app' : 'browser', dev.w && dev.h ? dev.w + ' × ' + dev.h : '', s.theme ? s.theme + ' mode' : '', s.started ? 'opened ' + rqWhen(s.started) : '', (s.errors || []).length + ' ' + pl((s.errors || []).length, 'error', 'errors')].filter(Boolean).join(' · ') }),
    $$('details', { open: (s.errors || []).length ? '' : null }, $$('summary', { text: 'Errors on the page (' + (s.errors || []).length + ')' }),
      table(s.errors || [], [{ h: 'Time', v: x => x.t, render: x => when(x.t), nw: true }, { h: 'Kind', v: x => x.kind }, { h: 'Message', v: x => x.msg }, { h: 'Where', v: x => x.where || '' }], { empty: 'No errors.', maxH: '300px' })),
    $$('details', {}, $$('summary', { text: 'Pages opened (' + (s.pages || []).length + ')' }),
      table(s.pages || [], [{ h: 'Time', v: x => x.t, render: x => when(x.t), nw: true }, { h: 'Page', v: x => x.page }], { maxH: '300px' })),
    $$('details', {}, $$('summary', { text: 'What the page loaded (' + (s.net || []).length + ')' }),
      table(s.net || [], [{ h: 'Time', v: x => x.t, render: x => when(x.t), nw: true }, { h: 'Read', v: x => x.m + ' ' + x.u }, { h: 'Status', v: x => x.s, r: true }, { h: 'Time taken', v: x => x.ms, r: true, render: x => x.ms + ' ms' }], { maxH: '300px' })),
    $$('details', {}, $$('summary', { text: 'What the server did for this person (' + (r.serverActivity || []).length + ')' }),
      table(r.serverActivity || [], [{ h: 'Time', v: x => x.ts, render: x => when(x.ts), nw: true }, { h: 'What', v: x => [x.event, x.feed || x.day || ''].filter(Boolean).join(' ') }, { h: 'Status', v: x => x.status, r: true }, { h: 'Rows', v: x => x.rows == null ? '' : x.rows, r: true }, { h: 'Time taken', v: x => x.ms, r: true, render: x => (x.ms == null ? '' : x.ms + ' ms') }], { maxH: '300px' })),
    $$('details', {}, $$('summary', { text: 'Device' }), $$('p', { cls: 'fb-hint', style: 'word-break:break-word', text: dev.ua || '' })));
}

function rqViewer(src, name) {
  const back = document.activeElement;
  const close = () => { document.removeEventListener('keydown', key, true); window.removeEventListener('hashchange', close); v.remove(); if (back && back.focus) try { back.focus(); } catch (e) { /* gone */ } };
  // Esc closes; Tab stays on the Close button (the only thing on top); going to another page closes it.
  const key = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } else if (e.key === 'Tab') { e.preventDefault(); v.querySelector('button').focus(); } };
  window.addEventListener('hashchange', close);
  const v = $$('div', { cls: 'rq-view', role: 'dialog', 'aria-modal': 'true', 'aria-label': name, onclick: close },
    $$('img', { src, alt: name }), $$('button', { type: 'button', cls: 'ibtn rq-view-x', 'aria-label': 'Close' }, svgIcon(ICON.x, 18)));
  document.body.append(v); document.addEventListener('keydown', key, true); v.querySelector('button').focus();
}
