// ---------- Malky's sheet on the pages (0.6.0, web app only) ----------
// A green double check means LightningStep and Malky's master billing sheet agree. "LightningStep only" marks numbers
// her sheet doesn't cover (census, money, check-in). The Tampermonkey copy inside LightningStep can't reach her sheet,
// so none of this shows there.
const CHECK2 = '<path d="M1.5 12.5l4.5 4.5L14.5 8.5"/><path d="M9.5 16l1 1L22.5 7.5"/>';
const mkSlot = id => WEB ? $$('div', { cls: 'mk wait', 'data-mk': id }) : null;
const lsOnly = () => WEB ? $$('div', { cls: 'mk only', title: 'Malky’s sheet doesn’t cover this number, so LightningStep is the only source.', text: 'LightningStep only' }) : null;
const lsOnlyChip = () => WEB ? $$('span', { cls: 'srcchip', title: 'Malky’s sheet doesn’t cover this page, so LightningStep is the only source.', text: 'LightningStep only' }) : null;
const mkLine = (kind, text, sub, title) => $$('div', { cls: 'mk ' + kind, title: title || null }, kind === 'ok' ? svgIcon(CHECK2, 15) : null, $$('span', {}, text, sub ? $$('span', { cls: 'sub', text: sub }) : null));
const mkThrough = K => K.through ? 'Her sheet is entered through ' + shortDate(fromIso(K.through)) : 'Nothing entered on her sheet yet';
function mkTileLine(id, K) {
  const checked = K.n.attended - K.n.later;
  if (!K.n.attended) return null;
  if (id === 'att') {
    const later = K.n.later ? K.n.later + ' after that not entered yet' : '';
    if (!checked) return mkLine('only', 'Not on Malky’s sheet yet', mkThrough(K) + '.');
    const all = K.n.verified === checked;
    return mkLine('ok', all ? (checked === 1 ? 'Verified in Malky’s sheet' : 'All ' + fmtN(checked) + ' verified in Malky’s sheet') : fmtN(K.n.verified) + ' of ' + fmtN(checked) + ' verified in Malky’s sheet', 'Her sheet: through ' + shortDate(fromIso(K.through)),
      'Attended days in LightningStep that Malky’s sheet also has: same person, same date, same program. ' + (later ? later.charAt(0).toUpperCase() + later.slice(1) + ', so they aren’t counted yet.' : 'Days after her last entered date aren’t counted yet.'));
  }
  if (id === 'ppl') {
    if (!K.n.peopleChecked) return null;
    return mkLine('ok', K.n.peopleVerified === K.n.peopleChecked ? 'Everyone verified in Malky’s sheet' : fmtN(K.n.peopleVerified) + ' of ' + fmtN(K.n.peopleChecked) + ' people fully verified', null, 'People whose every attended day (through her last entered date) is on Malky’s sheet.');
  }
  return null;
}
// Reads her sheet for the period's whole months and checks D (periodData: att and cen) against it. Fills the slots in
// box, then calls after(K, M). Nothing here holds up the page.
function fillMalky(box, P, D, after) {
  if (!WEB) return;
  const slots = () => [...box.querySelectorAll('[data-mk]')];
  slots().forEach(e => { e.textContent = 'Checking Malky’s sheet…'; });
  const myRoute = ROUTE_N; const todayIso = isoD(today0());
  const from = isoD(monthStart(fromIso(P.from))), to = [isoD(monthEnd(fromIso(P.to))), todayIso].sort()[0];
  malkyRows(from, to).then(M => {
    if (myRoute !== ROUTE_N) return;
    if (!M || M.problem) { slots().forEach(e => e.remove()); if (after) after(null, M); return; }
    const K = malkyCheck(D.att, D.cen, M, P.from, P.to);
    slots().forEach(e => { const el = mkTileLine(e.getAttribute('data-mk'), K); if (el) e.replaceWith(el); else e.remove(); });
    if (after) after(K, M);
  }).catch(err => { if (myRoute !== ROUTE_N) return; console.error(err); slots().forEach(e => e.remove()); if (after) after(null, { problem: err && err.signedOut ? 'Your Microsoft sign-in ended. Reload the page.' : 'Couldn’t read Malky’s sheet: ' + (err && err.message) }); });
}
// App Service adds #token=... to the address it comes back to, so the page to return to is kept for this tab only (start.js).
const mkSignInHref = () => '/.auth/login/aad?post_login_redirect_uri=/';
const mkRemember = () => { try { sessionStorage.setItem('ceo-after-signin', location.hash || '#ceo'); } catch (e) { /* storage off */ } };
function malkyProblemBox(M) {
  M = M || {};
  if (M.signIn) return $$('div', { cls: 'info' }, $$('b', { text: 'Malky’s sheet: ' }), 'to check these days against Malky’s master sheet, sign in once more. It takes a few seconds and you come right back here. ', $$('a', { cls: 'btn small', href: mkSignInHref(), onclick: mkRemember, style: 'margin-left:6px' }, 'Sign in again'));
  if (M.newerCopy) return $$('div', { cls: 'banner', text: 'A newer copy of Malky’s sheet (' + M.newerCopy.name + ', saved ' + usDate(new Date(M.newerCopy.modified)) + ') isn’t shared with you, so nothing is checked against the older copy. Ask Malky to share that copy with you; view only is enough.' });
  if (M.notShared) return $$('div', { cls: 'banner', text: 'Malky’s CROSS HOPE sheet isn’t shared with you, so these days can’t be checked against it. Ask Malky to share it with you; view only is enough.' });
  return $$('div', { cls: 'banner', text: M.problem || 'Couldn’t read Malky’s sheet.' });
}
// The Attendance page's card: where her sheet and LightningStep agree and where they don't.
function malkyCard(K, M, P) {
  const card = $$('section', { cls: 'card mt', id: 'malky' });
  const head = $$('div', { cls: 'hrow' }, $$('h2', {}, svgIcon(CHECK2, 20), ' Checked against Malky’s sheet'));
  card.append(head);
  if (!K) { card.append(malkyProblemBox(M)); return card; }
  const saved = new Date(M.source.modified);
  card.append($$('p', { cls: 'note', style: 'margin:2px 0 14px', text: M.source.name + ', last saved ' + shortDate(saved) + ' at ' + time12(saved) + (M.source.modifiedBy ? ' by ' + M.source.modifiedBy : '') + '. ' + mkThrough(K) + '. Read only: the dashboard never changes her sheet.' }));
  // (buttons, not #links: the address after # is the dashboard's page)
  const chip = (kind, n, word, id) => $$(id ? 'button' : 'span', { cls: 'mkchip ' + kind, type: id ? 'button' : null, onclick: id ? () => { const d = card.querySelector('#' + id); if (d) { d.open = true; d.scrollIntoView({ behavior: 'smooth', block: 'start' }); } } : null }, $$('b', { text: fmtN(n) }), ' ', word);
  card.append($$('div', { cls: 'mkchips' }, // ($$ skips the chips that are null)
    chip('ok', K.n.verified, 'verified'),
    K.n.missing ? chip('watch', K.n.missing, 'not on her sheet yet', 'mk-missing') : null,
    K.n.extra ? chip('watch', K.n.extra, 'on her sheet, not marked attended', 'mk-extra') : null,
    K.n.program ? chip('watch', K.n.program, 'program differs', 'mk-program') : null,
    K.payerDiff.length ? chip('info', K.payerDiff.length, pl(K.payerDiff.length, 'person’s payer differs', 'people’s payers differ'), 'mk-payer') : null,
    K.n.later ? chip('info', K.n.later, 'after ' + shortDate(fromIso(K.through)) + ', not entered yet') : null,
    K.notMatched.length ? chip('watch', K.notMatched.length, pl(K.notMatched.length, 'name', 'names') + ' not found in LightningStep', 'mk-names') : null,
    K.unclear ? chip('info', K.unclear, pl(K.unclear, 'line has', 'lines have') + ' an unclear date') : null));
  const sec = (id, title, rows, cols, note) => rows.length ? $$('details', { cls: 'more mt', id }, $$('summary', { text: title + ' (' + rows.length + ')' }), note ? $$('p', { cls: 'note', text: note }) : null, table(rows, cols, { maxH: '380px', sortI: cols[1] === dateCol ? 1 : 0 })) : null;
  // the name first: on a phone the first column stays put while the rest scrolls
  const dateCol = { h: 'Date', v: r => r.date, nw: true, render: r => shortDate(fromIso(r.date)) }, nameCol = { h: 'Name', v: r => r.name, w: '30%' };
  const miss = K.days.filter(d => d.state === 'missing'), prog = K.days.filter(d => d.state === 'program');
  card.append(...[ // (append() would print "null" for a list that's empty)
    sec('mk-missing', 'Attended in LightningStep, not on Malky’s sheet yet', miss, [nameCol, dateCol, { h: 'Program', v: r => r.program }, { h: 'Payer', v: r => payerLabel(r.payor) }, { h: 'Her sheet that day', v: r => r.otherCodes.join(', '), render: r => r.otherCodes.length ? r.otherCodes.join(', ') : 'Nothing' }],
      'Marked attended in LightningStep, on a date she has already entered, but her sheet has no PHP or IOP line for this person that day. "Her sheet that day" shows anything else she logged for them (90837 is an individual therapy session). Otherwise she may still be waiting on something, or it was missed.'),
    sec('mk-extra', 'On Malky’s sheet, not marked attended in LightningStep', K.extra, [nameCol, dateCol, { h: 'As she wrote it', v: r => r.theirName }, { h: 'Her program', v: r => r.program }, { h: 'Why', v: r => r.why }],
      'She has a PHP or IOP line, but LightningStep has no attended mark for that person that day. Either the day wasn’t marked in LightningStep, or her line has the wrong date.'),
    sec('mk-program', 'Program differs', prog, [nameCol, dateCol, { h: 'LightningStep', v: r => r.program }, { h: 'Malky’s sheet', v: r => r.theirs ? r.theirs.p : '' }]),
    sec('mk-payer', 'Payer differs', K.payerDiff.map(x => Object.assign({ date: '' }, x)), [{ h: 'Name', v: r => r.name }, { h: 'LightningStep payer', v: r => r.ours }, { h: 'Malky’s sheet', v: r => r.theirs }, { h: 'Days', v: r => r.days, r: true }],
      'The insurance on her sheet and the primary payer in LightningStep are different companies for these days. A bare "PASSE" on her sheet counts as either PASSE plan.'),
    sec('mk-names', 'Names on her sheet not found in LightningStep', K.notMatched, [{ h: 'As she wrote it', v: r => r.name }, { h: 'Lines', v: r => r.lines, r: true }],
      'No PHP or IOP person in LightningStep for these dates has a name close enough to match safely, so these lines aren’t counted either way.')].filter(Boolean));
  card.append($$('p', { cls: 'note', text: 'Verified means her sheet has a PHP or IOP line for the same person on the same date, in the same program. Names are matched even when spelled a little differently or written last name first. Days after ' + (K.through ? shortDate(fromIso(K.through)) : 'her last entered date') + ' aren’t counted as missing: she enters days once she has what she needs.' }));
  return card;
}
const mkPersonCell = (K, name) => { if (!K) return ''; const p = K.byPerson.get(nameKey(name)); if (!p || !p.checked) return '—'; return p.verified === p.checked ? $$('span', { cls: 'ck ok', title: 'Every checked day is on Malky’s sheet' }, svgIcon(CHECK2, 14), ' ' + p.verified + ' of ' + p.checked) : $$('span', { cls: 'ck part', text: p.verified + ' of ' + p.checked }); };
const mkDayWord = d => ({ verified: 'Verified', missing: 'Not on her sheet yet', later: 'Not entered yet', program: 'Program differs' })[d.state] || '';
