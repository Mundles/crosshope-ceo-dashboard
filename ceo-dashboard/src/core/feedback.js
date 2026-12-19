// ---------- "Request a feature or report a problem" (0.9.0, web app only) ----------
// A button next to the question mark on every page. Abigail types what she'd like or what went wrong, can add pictures
// or screenshots and record a voice memo, and the dashboard adds a picture of the page and this visit's activity
// (pages opened, the dashboard's reads with their status and time, errors). The web app's server turns the voice memo
// into text and emails everything from her own Microsoft account to Mendy. His Requests page lists them from his
// mailbox. Nothing is kept in this browser: the activity lists below live in memory and go when the tab closes.
const FBS = { started: new Date().toISOString(), pages: [], net: [], errors: [] };
const fbNow = () => new Date().toISOString();
if (WEB && !IN_NODE) {
  const own = location.origin, orig = window.fetch.bind(window);
  window.fetch = async function (input, init) {
    const t0 = performance.now(), u = fbPath(typeof input === 'string' ? input : (input && input.url) || '', own);
    const m = String((init && init.method) || (input && input.method) || 'GET').toUpperCase();
    const keep = e => { if (!/^\/api\/feedback/.test(u)) fbKeep(FBS.net, Object.assign({ t: fbNow(), m, u, ms: Math.round(performance.now() - t0) }, e), FB_LIMITS.keep); };
    try { const r = await orig(input, init); keep({ s: r.status }); return r; } catch (e) { keep({ s: 0, err: String((e && e.name) || 'error') }); throw e; }
  };
  const err = (kind, msg, where) => fbKeep(FBS.errors, { t: fbNow(), kind, msg: String(msg == null ? '' : msg).slice(0, 300), where: String(where || '').slice(0, 120) }, 100);
  const text = x => { if (x && x.message) return x.message; if (typeof x === 'string') return x; try { return JSON.stringify(x); } catch (e) { return String(x); } };
  window.addEventListener('error', e => err('error', e.message, (String(e.filename || '').split('/').pop() || '') + (e.lineno ? ':' + e.lineno : '')));
  window.addEventListener('unhandledrejection', e => err('promise', text(e.reason)));
  ['error', 'warn'].forEach(level => { const o = console[level].bind(console); console[level] = (...a) => { try { err('console.' + level, a.map(text).join(' ')); } catch (e) { /* never break logging */ } o(...a); }; });
  const pg = () => fbKeep(FBS.pages, { t: fbNow(), page: location.hash.slice(0, 200) }, 200);
  window.addEventListener('hashchange', pg); pg();
}
const fbSession = () => ({
  started: FBS.started, sent: fbNow(), page: location.hash.slice(0, 200), version: VERSION,
  theme: document.documentElement.getAttribute('data-theme') || '', loadedAt: APP.loadedAt ? APP.loadedAt.toISOString() : null,
  device: { ua: navigator.userAgent.slice(0, 300), w: window.innerWidth, h: window.innerHeight, dpr: window.devicePixelRatio || 1,
    standalone: !!((window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone),
    touch: !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches), lang: navigator.language || '',
    tz: (Intl.DateTimeFormat().resolvedOptions().timeZone || '') },
  pages: FBS.pages.slice(), net: FBS.net.slice(), errors: FBS.errors.slice()
});

// A canvas as a JPEG near the size asked for (tries a few qualities, keeps the first that fits).
async function fbJpeg(canvas, target) {
  let last = null;
  for (const q of [0.82, 0.7, 0.58, 0.46]) {
    last = await new Promise((ok, no) => { try { canvas.toBlob(b => (b ? ok(b) : no(new Error('picture'))), 'image/jpeg', q); } catch (e) { no(e); } });
    if (last.size <= target) return last;
  }
  return last;
}
// A picture or screenshot she adds: shrunk so the longest side is at most 1,400 pixels, saved as JPEG.
async function fbShrink(file) {
  let img = null, url = null;
  try { img = await createImageBitmap(file); } catch (e) {
    url = URL.createObjectURL(file);
    img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('That picture couldn’t be opened.')); i.src = url; });
  }
  try {
    const w0 = img.width || img.naturalWidth, h0 = img.height || img.naturalHeight; if (!w0 || !h0) throw new Error('That picture couldn’t be opened.');
    const s = Math.min(1, FB_LIMITS.pictureMaxSide / Math.max(w0, h0)), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w0 * s)); c.height = Math.max(1, Math.round(h0 * s));
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
    return await fbJpeg(c, FB_LIMITS.pictureTarget);
  } finally { if (url) URL.revokeObjectURL(url); if (img && img.close) try { img.close(); } catch (e) { /* not a bitmap */ } }
}
// A picture of the part of the page she's looking at: a copy of the page drawn into an image. Some browsers refuse
// (an older iPhone may); then she's told she can add a screenshot herself.
async function fbPagePicture() {
  const W = Math.max(320, Math.min(window.innerWidth, 1600)), H = Math.max(320, Math.min(window.innerHeight, 1400)), y = window.scrollY || 0;
  const clone = document.body.cloneNode(true);
  const src = document.body.querySelectorAll('input,select,textarea'), dst = clone.querySelectorAll('input,select,textarea');
  src.forEach((el, i) => { const c = dst[i]; if (!c) return;
    if (el.type === 'checkbox' || el.type === 'radio') { if (el.checked) c.setAttribute('checked', ''); else c.removeAttribute('checked'); }
    else if (el.tagName === 'SELECT') [...c.options].forEach((o, k) => { if (k === el.selectedIndex) o.setAttribute('selected', ''); else o.removeAttribute('selected'); });
    else if (el.tagName === 'TEXTAREA') c.textContent = el.value; else if (el.type !== 'file') c.setAttribute('value', el.value); });
  clone.querySelectorAll('script,.fb-wrap,.tour-block,.tour-hole,.tour-card,.tour-arrow,.tour-live,.toast,.thmenu').forEach(n => n.remove());
  const bg = getComputedStyle(document.body).backgroundColor || '#F6F7F9';
  const root = document.createElement('div'); root.className = 'fbroot'; root.setAttribute('data-theme', document.documentElement.getAttribute('data-theme') || 'light');
  root.setAttribute('style', 'width:' + W + 'px;height:' + H + 'px;overflow:hidden;position:relative;background:' + bg);
  const style = document.createElement('style'); style.textContent = fbPictureCss([...document.querySelectorAll('style')].map(s => s.textContent).join('\n'));
  const body = document.createElement('div'); body.className = ('fbbody ' + document.body.className).trim();
  while (clone.firstChild) body.appendChild(clone.firstChild);
  const shift = document.createElement('div'); shift.setAttribute('style', 'position:absolute;left:0;top:' + (-y) + 'px;width:' + W + 'px'); shift.appendChild(body);
  root.append(style, shift);
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '"><foreignObject x="0" y="0" width="100%" height="100%">' + new XMLSerializer().serializeToString(root) + '</foreignObject></svg>';
  const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('page picture')); i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); });
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, W, H); g.drawImage(img, 0, 0);
  return fbJpeg(c, FB_LIMITS.pageTarget); // a browser that taints the canvas throws here
}
async function fbB64(blob) {
  const b = new Uint8Array(await blob.arrayBuffer()); let s = '';
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
  return btoa(s);
}

// ----- the voice memo: the microphone through Web Audio, kept as 16,000-a-second mono WAV -----
async function fbRecStart() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('This browser can’t record. You can type instead.');
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true } });
  const Ctx = window.AudioContext || window.webkitAudioContext, ctx = new Ctx();
  try { await ctx.resume(); } catch (e) { /* already running */ }
  const srcNode = ctx.createMediaStreamSource(stream), proc = ctx.createScriptProcessor(4096, 1, 1), chunks = [];
  const r = { stream, ctx, srcNode, proc, chunks, rate: ctx.sampleRate, t0: Date.now(), peak: 0 };
  proc.onaudioprocess = e => {
    const d = e.inputBuffer.getChannelData(0); chunks.push(new Float32Array(d));
    if (r.peak === 0) for (let i = 0; i < d.length; i++) { const v = Math.abs(d[i]); if (v > 0) { r.peak = v; break; } }
  };
  srcNode.connect(proc); proc.connect(ctx.destination); // the processor's own output stays silent
  return r;
}
async function fbRecStop(r) {
  try { r.proc.disconnect(); r.srcNode.disconnect(); } catch (e) { /* already stopped */ }
  r.stream.getTracks().forEach(t => t.stop());
  try { await r.ctx.close(); } catch (e) { /* closed */ }
  let n = 0; r.chunks.forEach(c => { n += c.length; });
  const all = new Float32Array(n); let o = 0; r.chunks.forEach(c => { all.set(c, o); o += c.length; });
  const pcm = fbResample(all, r.rate, FB_LIMITS.voiceRate);
  return { blob: new Blob([fbWav(pcm, FB_LIMITS.voiceRate)], { type: 'audio/wav' }), seconds: pcm.length / FB_LIMITS.voiceRate };
}

// ----- the form -----
function fbOpen() {
  if (document.querySelector('.fb-wrap')) return;
  if (TOUR.on) endTour(true);
  closeThemeMenu(false); toggleSheet(false);
  const st = { kind: 'feature', pics: [], voice: null, rec: null, timer: 0, page: null, pageTried: false, includePage: true, sending: false, urls: [] };
  const url = b => { const u = URL.createObjectURL(b); st.urls.push(u); return u; };
  const back = document.activeElement;
  const pagePic = fbPagePicture().then(b => { st.page = b; }, () => { st.page = null; }).finally(() => { st.pageTried = true; paintPage(); });

  const close = () => {
    if (st.sending) return;
    if (st.rec) fbRecStop(st.rec).catch(() => {});
    clearInterval(st.timer); st.urls.forEach(u => URL.revokeObjectURL(u));
    document.removeEventListener('keydown', onKey, true);
    [document.querySelector('header.top'), document.querySelector('.wrap'), document.querySelector('nav.tabs')].forEach(n => { if (n) n.inert = false; });
    wrap.remove(); if (back && back.focus) try { back.focus(); } catch (e) { /* gone */ }
  };
  const onKey = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } };

  const kindBtns = [['feature', 'Request a feature'], ['problem', 'Report a problem']].map(([k, t]) =>
    $$('button', { type: 'button', 'aria-pressed': String(st.kind === k), text: t, onclick: () => { st.kind = k; kindBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.k === st.kind))); text.placeholder = k === 'problem' ? 'What went wrong? What were you doing when it happened?' : 'What would you like the dashboard to do?'; } }));
  kindBtns[0].dataset.k = 'feature'; kindBtns[1].dataset.k = 'problem';
  const text = $$('textarea', { id: 'fb-text', rows: 5, maxlength: String(FB_LIMITS.textMax), placeholder: 'What would you like the dashboard to do?', oninput: () => paintSend() });

  // voice memo
  const voiceBox = $$('div', { cls: 'fb-voice' });
  const paintVoice = () => {
    voiceBox.innerHTML = '';
    if (st.rec) {
      const secs = (Date.now() - st.rec.t0) / 1000;
      voiceBox.append($$('span', { cls: 'fb-dot', 'aria-hidden': 'true' }), $$('span', { cls: 'fb-clock', text: 'Recording ' + fbClock(secs) + ' of ' + fbClock(FB_LIMITS.voiceSeconds) }),
        $$('button', { type: 'button', cls: 'btn main', onclick: stopRec }, svgIcon(ICON.stop, 16), ' Stop'));
    } else if (st.voice) {
      voiceBox.append($$('audio', { controls: '', src: st.voice.url, preload: 'metadata' }), $$('span', { cls: 'fb-clock', text: fbClock(st.voice.seconds) }),
        $$('button', { type: 'button', cls: 'btn', onclick: () => { st.voice = null; paintVoice(); paintSend(); } }, svgIcon(ICON.trash, 16), ' Delete'),
        $$('button', { type: 'button', cls: 'btn', onclick: startRec }, svgIcon(ICON.mic, 16), ' Record again'));
    } else {
      voiceBox.append($$('button', { type: 'button', cls: 'btn', onclick: startRec }, svgIcon(ICON.mic, 16), ' Record a voice memo'),
        $$('span', { cls: 'fb-hint', text: 'Up to 2 minutes. Mendy gets the recording and the words in writing.' }));
    }
  };
  async function startRec() {
    if (st.rec) return;
    msg('');
    try { st.rec = await fbRecStart(); } catch (e) {
      st.rec = null;
      msg(e && (e.name === 'NotAllowedError' || e.name === 'SecurityError') ? 'The microphone is turned off for this site. Allow it in your browser’s settings, or type instead.' : (e && e.message) || 'Recording didn’t start.');
      return;
    }
    st.timer = setInterval(() => { if (!st.rec) return; if ((Date.now() - st.rec.t0) / 1000 >= FB_LIMITS.voiceSeconds) stopRec(); else paintVoice(); }, 500);
    // A phone can hand over a microphone that sends nothing (iPhone sometimes leaves the sound paused). A real
    // microphone always picks up a little sound, so nothing at all after 3 seconds means stop and say so, before she
    // talks for 2 minutes into nothing.
    const mine = st.rec;
    setTimeout(async () => {
      if (st.rec !== mine || mine.peak > 0) return;
      st.rec = null; clearInterval(st.timer);
      try { await fbRecStop(mine); } catch (e) { /* stopped */ }
      paintVoice(); paintSend();
      msg('The microphone isn’t sending any sound. Tap Record a voice memo again, or type instead.');
    }, 3000);
    paintVoice(); paintSend();
  }
  async function stopRec() {
    const r = st.rec; if (!r) return; st.rec = null; clearInterval(st.timer);
    try { const v = await fbRecStop(r); st.voice = v.seconds >= 0.5 ? { blob: v.blob, seconds: v.seconds, url: url(v.blob) } : null; if (!st.voice) msg('That recording was too short.'); }
    catch (e) { msg('The recording couldn’t be saved. Try again.'); }
    paintVoice(); paintSend();
  }

  // pictures
  const picInput = $$('input', { type: 'file', accept: 'image/*', multiple: '', cls: 'fb-file', 'aria-label': 'Add pictures or screenshots', onchange: async () => {
    const files = [...picInput.files]; picInput.value = '';
    for (const f of files) {
      if (st.pics.length >= FB_LIMITS.pictures) { msg('Up to ' + FB_LIMITS.pictures + ' pictures.'); break; }
      try { const b = await fbShrink(f); st.pics.push({ blob: b, url: url(b), name: (f.name || 'picture').replace(/\.[^.]*$/, '').slice(0, 60) + '.jpg' }); }
      catch (e) { msg((e && e.message) || 'That picture couldn’t be added.'); }
    }
    paintPics(); paintSend();
  } });
  const picsBox = $$('div', { cls: 'fb-pics' });
  const paintPics = () => {
    picsBox.innerHTML = '';
    st.pics.forEach((p, i) => picsBox.append($$('div', { cls: 'fb-thumb' }, $$('img', { src: p.url, alt: 'Picture ' + (i + 1) }),
      $$('button', { type: 'button', cls: 'fb-x', 'aria-label': 'Remove picture ' + (i + 1), onclick: () => { st.pics.splice(i, 1); paintPics(); paintSend(); } }, svgIcon(ICON.x, 14)))));
    if (st.pics.length < FB_LIMITS.pictures) picsBox.append($$('label', { cls: 'btn fb-add' }, svgIcon(ICON.image, 16), ' Add pictures or screenshots', picInput));
  };

  // the picture of the page
  const pageBox = $$('div', { cls: 'fb-page' });
  const pageChk = $$('input', { type: 'checkbox', checked: '', id: 'fb-page-on', onchange: () => { st.includePage = pageChk.checked; } });
  const paintPage = () => {
    pageBox.innerHTML = '';
    if (!st.pageTried) { pageBox.append($$('span', { cls: 'fb-hint', text: 'Making a picture of this page…' })); return; }
    if (!st.page) { pageBox.append($$('span', { cls: 'fb-hint', text: 'A picture of this page couldn’t be made on this device. If it helps, take a screenshot and add it above.' })); return; }
    pageBox.append($$('label', { cls: 'c', for: 'fb-page-on' }, pageChk, ' Include a picture of this page'), $$('img', { cls: 'fb-pageimg', src: url(st.page), alt: 'Picture of this page' }));
  };

  const msgBox = $$('p', { cls: 'fb-msg', role: 'status', 'aria-live': 'polite' });
  const msg = (t, good) => { msgBox.textContent = t || ''; msgBox.classList.toggle('good', !!good); };
  const sendBtn = $$('button', { type: 'button', cls: 'btn main', onclick: send }, 'Send to Mendy');
  const paintSend = () => { sendBtn.disabled = st.sending || !!st.rec || !(text.value.trim() || st.voice || st.pics.length); };

  async function send() {
    if (sendBtn.disabled) return;
    st.sending = true; paintSend(); msg(st.voice ? 'Sending… turning the voice memo into text can take up to a minute.' : 'Sending…');
    let posted = false;
    try {
      await Promise.race([pagePic, new Promise(r => setTimeout(r, 4000))]);
      const body = {
        kind: st.kind, text: text.value.slice(0, FB_LIMITS.textMax),
        pictures: await Promise.all(st.pics.map(async p => ({ name: p.name, type: 'image/jpeg', data: await fbB64(p.blob) }))),
        page: st.includePage && st.page ? { type: 'image/jpeg', data: await fbB64(st.page) } : null,
        audio: st.voice ? { type: 'audio/wav', seconds: Math.round(st.voice.seconds * 10) / 10, data: await fbB64(st.voice.blob) } : null,
        session: fbSession()
      };
      posted = true;
      const j = await webJson(await webFetch('/api/feedback', { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, JH), body: JSON.stringify(body) }));
      st.sending = false;
      card.innerHTML = '';
      card.append(...[$$('h2', { id: 'fb-title' }, svgIcon(ICON.check, 20), ' Sent to Mendy'),
        $$('p', { text: j.partsSent && j.partsSent < j.parts ? 'Mendy got part ' + j.partsSent + ' of ' + j.parts + ' by email. The rest didn’t go through (' + (j.partialProblem || 'try the pictures again') + ').' : 'Thanks. Mendy got it by email' + (j.parts > 1 ? ' (in ' + j.parts + ' parts, to fit the pictures)' : '') + '.' }),
        j.transcript ? $$('div', { cls: 'fb-heard' }, $$('b', { text: 'What the voice memo said: ' }), j.transcript) : null,
        j.transcriptProblem ? $$('p', { cls: 'fb-hint', text: 'The voice memo went as a recording; it couldn’t be turned into text this time.' }) : null,
        $$('div', { cls: 'fb-foot' }, $$('button', { type: 'button', cls: 'btn main', onclick: close }, 'Close'))].filter(Boolean));
      const b = card.querySelector('.fb-foot .btn'); if (b) b.focus();
    } catch (e) {
      st.sending = false; paintSend();
      if (e && (e.signedOut || /sign in again/i.test(String(e.message || '')))) {
        msg('Your Microsoft sign-in needs renewing, so it wasn’t sent. Copy what you wrote first (signing in again clears this form), then ');
        msgBox.append($$('a', { href: mkSignInHref(), onclick: () => mkRemember() }, 'sign in again'), '.');
      } else if (posted && e instanceof TypeError) msg('The connection dropped. It may have gone through anyway, so send it again only if Mendy says he didn’t get it.');
      else { const m = String((e && e.message) || 'something went wrong').replace(/\.+$/, ''); msg('It wasn’t sent: ' + m + (/try again/i.test(m) ? '.' : '. Try again in a moment.')); }
    }
  }

  const head = $$('div', { cls: 'fb-head' }, $$('h2', { id: 'fb-title' }, svgIcon(ICON.chat, 20), ' Request a feature or report a problem'),
    $$('button', { type: 'button', cls: 'ibtn fb-close', 'aria-label': 'Close', onclick: close }, svgIcon(ICON.x, 18)));
  const auto = $$('details', { cls: 'fb-auto' }, $$('summary', { text: 'What else goes with it' }),
    $$('ul', {}, $$('li', { text: 'Which page you’re on and its settings, the dashboard version, and phone or computer.' }),
      $$('li', { text: 'This visit’s activity: the pages you opened, what the dashboard loaded and how long it took, and any errors.' }),
      $$('li', { text: 'The picture of this page, if the box above is ticked. It can show names, so it only goes to Mendy’s CrossHope email.' })));
  const card = $$('div', { cls: 'fb-card', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'fb-title' },
    head, $$('div', { cls: 'seg fb-kind', role: 'group', 'aria-label': 'What kind' }, kindBtns),
    $$('label', { cls: 'fb-lbl', for: 'fb-text', text: 'In your words' }), text,
    voiceBox, picsBox, pageBox, auto, msgBox,
    $$('div', { cls: 'fb-foot' }, $$('button', { type: 'button', cls: 'btn', onclick: close }, 'Cancel'), sendBtn));
  const wrap = $$('div', { cls: 'fb-wrap' }, $$('div', { cls: 'fb-scrim', 'aria-hidden': 'true', onclick: close }), card);
  document.body.append(wrap);
  [document.querySelector('header.top'), document.querySelector('.wrap'), document.querySelector('nav.tabs')].forEach(n => { if (n) n.inert = true; });
  document.addEventListener('keydown', onKey, true);
  paintVoice(); paintPics(); paintPage(); paintSend();
  setTimeout(() => text.focus(), 50);
}
