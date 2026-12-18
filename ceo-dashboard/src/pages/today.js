
// ---------- Today's check-in ----------
// Who is on today's PHP and IOP list and who has been marked attended, from LightningStep's Attendance page lists.
// 0.7.0 (web app): the day's group check under it: who was absent and why (excused or not, and the reason from the
// absence note), who was discharged, nobody marked, and on a finished day whose note isn't signed, with an "Up to date"
// line once Christy, Tamara and Connie have done their part. Read only.
RENDER.today = async box => {
  const todayIso = isoD(today0());
  const pick = APP.params.get('d') && /^\d{4}-\d{2}-\d{2}$/.test(APP.params.get('d')) ? APP.params.get('d') : todayIso;
  const day = await attendanceDay(pick); const B = checkInBoard(day.enrolled, day.attended);
  const isToday = pick === todayIso; const dt = fromIso(pick);
  const di = $$('input', { type: 'date', value: pick, max: todayIso, 'aria-label': 'Day', style: 'font-size:14px;padding:8px;border:1px solid var(--line2);border-radius:8px;min-height:40px' });
  di.addEventListener('change', () => { if (/^\d{4}-\d{2}-\d{2}$/.test(di.value)) go('today', { d: di.value }); });
  box.append($$('div', { cls: 'hrow' }, $$('div', {}, $$('h1', {}, isToday ? 'Today’s check-in' : 'Check-in for ' + longDate(dt), lsOnlyChip()), $$('p', { cls: 'sub', style: 'margin-bottom:0', text: longDate(dt) + ' · PHP and IOP at CrossHope' + (isToday ? ' · refreshes every 5 minutes' : '') })),
    $$('div', { style: 'display:flex;gap:8px;flex-wrap:wrap;align-items:center' }, $$('label', { style: 'font-size:13px;color:var(--text2);display:flex;gap:8px;align-items:center' }, 'Day', di), isToday ? null : $$('a', { cls: 'btn', href: hashFor('today') }, 'Back to today'), lsLink('Open Attendance in LightningStep', '/attendance', 'btn'))));
  box.append($$('div', { cls: 'mt' }));
  const hol = holidayName(pick);
  if (!isWeekday(dt)) box.append($$('div', { cls: 'info', text: 'That’s a weekend day. PHP and IOP don’t meet on weekends.' }));
  else if (hol && !day.attended.length) box.append($$('div', { cls: 'info', text: (isToday ? 'Today is ' : 'That day was ') + hol + '. The clinic is closed, so nobody on the list is flagged.' }));
  const totalOn = ['PHP', 'IOP'].reduce((a, p) => a + B[p].marked.length + B[p].open.length, 0), totalMarked = B.PHP.marked.length + B.IOP.marked.length;
  box.append($$('div', { cls: 'tiles' },
    tile('Marked present', fmtN(totalMarked), 'of ' + totalOn + ' on the PHP and IOP list', true),
    APP.notMarkedTile = tile('Not marked yet', fmtN(totalOn - totalMarked), hol && !totalMarked ? 'Clinic closed, ' + hol : isToday ? 'Absent, or not marked yet' : 'Absent, or never marked'),
    tile('PHP', B.PHP.marked.length + ' of ' + (B.PHP.marked.length + B.PHP.open.length), 'marked present'),
    tile('IOP', B.IOP.marked.length + ' of ' + (B.IOP.marked.length + B.IOP.open.length), 'marked present')));
  const listCard = prog => { const b = B[prog]; return $$('section', { cls: 'card' }, $$('h2', { text: prog, style: 'margin-bottom:8px' }),
    $$('div', { cls: 'lists' },
      $$('div', {}, $$('div', { style: 'display:flex;gap:8px;align-items:center' }, status('ok', 'Marked present'), $$('b', { text: String(b.marked.length) })), b.marked.length ? $$('ul', { cls: 'plist', style: 'columns:1' }, b.marked.map(n => $$('li', { text: n }))) : $$('p', { cls: 'note', text: 'Nobody marked yet.' })),
      $$('div', {}, $$('div', { style: 'display:flex;gap:8px;align-items:center' }, status(b.open.length ? (hol && !day.attended.length ? 'info' : isToday ? 'watch' : 'need') : 'ok', 'Not marked'), $$('b', { text: String(b.open.length) })), b.open.length ? $$('ul', { cls: 'plist', style: 'columns:1' }, b.open.map(n => $$('li', { text: n }))) : $$('p', { cls: 'note', text: 'Everyone on the list is marked.' })))); };
  const gcBox = $$('div', { style: 'margin-top:16px' }); box.append(gcBox);
  const grid = $$('div', { cls: 'grid2e' }, listCard('PHP'), listCard('IOP')); box.append(grid);
  const gcNote = $$('p', { cls: 'note', text: '"Marked present" means someone marked the person attended (in the group or at check-in). "Not marked" can mean absent, or not marked yet. A day with no mark gets no charge.' });
  box.append(gcNote);
  if (WEB && isWeekday(dt) && !(hol && !day.attended.length)) fillGroupCheck(gcBox, grid, gcNote, day, pick, todayIso);
  box.append(foot('From LightningStep’s Attendance page lists for ' + usDate(dt) + ', CrossHope (location 21). Test patients are left out.'));
  if (isToday) APP.timers.push(setInterval(() => { if (document.visibilityState === 'visible' && APP.page === 'today') { CACHE.delete('day:' + pick); CACHE.delete('daycheck:' + pick); [...CACHE.keys()].filter(k => k.startsWith('dc:' + pick + ':')).forEach(k => CACHE.delete(k)); route(); } }, 5 * 60e3));
};

// The day's group check (0.7.0, web app): fills in after the page shows; nothing here holds the page up.
function fillGroupCheck(gcBox, grid, gcNote, day, pick, todayIso) {
  const myRoute = ROUTE_N, isToday = pick === todayIso;
  gcBox.append($$('p', { cls: 'note', text: 'Checking the group sessions for absences, reasons and notes…' }));
  Promise.allSettled([dayCheck(pick), discharges(pick, [nextWeekdayIso(pick), todayIso].sort()[0])]).then(([c1, c2]) => {
    if (myRoute !== ROUTE_N) return;
    if (c1.status === 'rejected') throw c1.reason;
    const chk = c1.value, dcs = c2.status === 'fulfilled' ? c2.value : [];
    gcBox.textContent = '';
    if (!chk || chk.problem) { CACHE.delete('daycheck:' + pick); gcBox.append($$('div', { cls: 'info', text: 'Couldn’t check the group sessions: ' + ((chk && chk.problem) || 'no answer') + ' The lists below are from the Attendance page only.' })); return; }
    const G = groupCheckBoard(day.enrolled, day.attended, chk, dcs, { day: pick, finished: !!chk.finished });
    // A day that wasn't over yet is kept only 3 minutes in this tab, so the next morning shows the finished day.
    if (!chk.finished) setTimeout(() => { CACHE.delete('daycheck:' + pick); CACHE.delete('day:' + pick); [...CACHE.keys()].filter(k => k.startsWith('dc:' + pick + ':')).forEach(k => CACHE.delete(k)); }, 3 * 60e3);
    gcBox.append(groupCheckStatus(G, isToday));
    if (c2.status === 'rejected') gcBox.append($$('p', { cls: 'note', text: 'The discharge list didn’t load, so anyone discharged shows as not marked. Press Refresh to try again.' }));
    const nt = APP.notMarkedTile;
    if (nt && nt.isConnected) nt.replaceWith(tile('Not marked', fmtN(G.n.notMarked), G.n.absent + ' absent' + (G.n.discharged ? ', ' + G.n.discharged + ' discharged' : '') + ' (see below)'));
    grid.replaceWith($$('div', { cls: 'grid2e' }, groupCheckCard(G, 'PHP', isToday), groupCheckCard(G, 'IOP', isToday)));
    gcNote.textContent = '"Absent" comes from the group session marks: Excused or Not excused, with the reason Christy or Tamara picked on the absence note. "Not marked" means nobody marked the person present or absent. On a finished day, "note not signed" means the group note isn’t written and signed yet. Read only: the dashboard never changes LightningStep.' + (pick < '2026-12-17' ? ' Absence reasons started Dec 17, 2026, so earlier absences show "Not given".' : '');
  }).catch(err => {
    if (myRoute !== ROUTE_N) return;
    console.error(err); gcBox.textContent = '';
    if (err && err.signedOut) gcBox.append($$('div', { cls: 'info' }, 'Your Microsoft sign-in ended, so the group sessions couldn’t be checked. ', $$('a', { cls: 'btn small', href: mkSignInHref(), onclick: mkRemember, style: 'margin-left:6px' }, 'Sign in again')));
    else gcBox.append($$('div', { cls: 'info', text: 'Couldn’t check the group sessions: ' + (err && err.message) }));
  });
}
function groupCheckStatus(G, isToday) {
  const n = G.n, todo = groupCheckTodo(G);
  const counts = n.absent + ' absent' + (n.discharged ? ', ' + n.discharged + ' discharged' : '') + ', ' + n.notMarked + ' not marked' + (n.sameName ? ', ' + n.sameName + ' with a shared name' : '');
  if (!n.sessions) return $$('div', { cls: 'info' }, $$('b', { text: 'No PHP or IOP group session in LightningStep for this day. ' }), 'Without one there are no group marks, absence reasons or group notes. Connie (or whoever ran group) makes the session in LightningStep.');
  if (isToday || !G.finished) return $$('div', { cls: 'info' }, $$('b', { text: isToday ? 'Group is today. ' : 'This day isn’t over yet in Arkansas. ' }), 'So far: ' + counts + '. Absences and reasons fill in as Christy marks them; notes are checked once the day is over. Tamara’s Morning check finishes the day the next weekday morning.');
  if (G.upToDate) return $$('div', { cls: 'info', style: 'background:var(--okBg);border-color:var(--ok);color:var(--ok)' }, $$('b', { text: '✓ Up to date. ' }), 'Everyone on the PHP and IOP list is marked, every absence has a reason, and every group note (present and absent) is signed. ' + counts + '.');
  return $$('div', { cls: 'info', style: 'background:var(--watchBg);border-color:var(--watch);color:var(--watch)' },
    $$('b', { text: 'Not up to date yet. ' }), 'Still open:',
    $$('ul', { style: 'margin:6px 0 0 18px;padding:0' }, todo.map(t => $$('li', {}, t.text + ' ', $$('span', { style: 'color:var(--text2)', text: '· ' + t.who })))));
}
function groupCheckCard(G, prog, isToday) {
  const b = G[prog];
  const head = (kind, word, count, first) => $$('div', { style: 'display:flex;gap:8px;align-items:center' + (first ? '' : ';margin-top:12px') }, status(kind, word), $$('b', { text: String(count) }));
  const small = (t, warn) => $$('span', { cls: warn ? 'warn' : '', style: warn ? 'font-weight:600' : 'color:var(--text2)', text: t });
  const presentLi = x => $$('li', {}, x.name, x.groupSaysAbsent ? small(' · group says absent', true) : null, x.notInGroup ? small(' · not marked present in group, so no note yet', true) : null,
    x.noSession ? small(' · not in the group session', true) : null, x.noteOpen ? small(' · note not signed', true) : null, x.unread ? small(' · note couldn’t be read', true) : null);
  const absentLi = x => $$('li', {}, x.name, small(' · ' + x.kindWord + ': '), x.noReason || x.unread ? small(x.reason, true) : small(x.reason), x.otherList ? small(' (that reason belongs to the other list: check the mark)', true) : null, x.noteOpen ? small(' · note not signed', true) : null);
  const left = $$('div', {}, head('ok', 'Marked present', b.present.length, true), b.present.length ? $$('ul', { cls: 'plist', style: 'columns:1' }, b.present.map(presentLi)) : $$('p', { cls: 'note', text: 'Nobody marked present.' }));
  const right = $$('div', {},
    head(b.absent.length ? (b.absent.some(x => x.noReason) ? 'watch' : 'info') : 'ok', 'Absent', b.absent.length, true),
    b.absent.length ? $$('ul', { cls: 'plist', style: 'columns:1' }, b.absent.map(absentLi)) : $$('p', { cls: 'note', text: 'Nobody marked absent.' }),
    head(b.notMarked.length ? (isToday ? 'watch' : 'need') : 'ok', 'Not marked', b.notMarked.length),
    b.notMarked.length ? $$('ul', { cls: 'plist', style: 'columns:1' }, b.notMarked.map(x => $$('li', { text: x.name }))) : $$('p', { cls: 'note', text: 'Everyone on the list is marked.' }),
    b.discharged.length ? head('info', 'Discharged', b.discharged.length) : null,
    b.discharged.length ? $$('ul', { cls: 'plist', style: 'columns:1' }, b.discharged.map(x => $$('li', {}, x.name, small(' · ' + usDate(fromIso(x.date)) + (x.type ? ', ' + x.type.replace(/^discharge\s+/i, '') : ''))))) : null,
    b.sameName.length ? head('watch', 'Same name, check', b.sameName.length) : null,
    b.sameName.length ? $$('ul', { cls: 'plist', style: 'columns:1' }, b.sameName.map(x => $$('li', {}, x.name, small(' · two people share this name; check them in LightningStep', true)))) : null,
    b.notOnList.length ? head(b.notOnList.some(x => x.mark === 'present') ? 'watch' : 'info', 'In group, not on the list', b.notOnList.length) : null,
    b.notOnList.length ? $$('ul', { cls: 'plist', style: 'columns:1' }, b.notOnList.map(x => $$('li', {}, x.name, small(' · ' + x.markWord + ', not on the ' + prog + ' census that day', x.mark === 'present')))) : null);
  return $$('section', { cls: 'card' }, $$('h2', { text: prog, style: 'margin-bottom:4px' }), b.sessions > 1 ? $$('p', { cls: 'note', text: b.sessions + ' group sessions that day; marks from all of them are counted.' }) : null, $$('div', { cls: 'lists' }, right, left));
}
