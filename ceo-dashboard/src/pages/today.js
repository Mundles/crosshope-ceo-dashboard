
// ---------- Today's check-in ----------
// Who is on today's PHP and IOP list and who has been marked attended, from LightningStep's Attendance page lists.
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
    tile('Not marked yet', fmtN(totalOn - totalMarked), hol && !totalMarked ? 'Clinic closed, ' + hol : isToday ? 'Absent, or not marked yet' : 'Absent, or never marked'),
    tile('PHP', B.PHP.marked.length + ' of ' + (B.PHP.marked.length + B.PHP.open.length), 'marked present'),
    tile('IOP', B.IOP.marked.length + ' of ' + (B.IOP.marked.length + B.IOP.open.length), 'marked present')));
  const listCard = prog => { const b = B[prog]; return $$('section', { cls: 'card' }, $$('h2', { text: prog, style: 'margin-bottom:8px' }),
    $$('div', { cls: 'lists' },
      $$('div', {}, $$('div', { style: 'display:flex;gap:8px;align-items:center' }, status('ok', 'Marked present'), $$('b', { text: String(b.marked.length) })), b.marked.length ? $$('ul', { cls: 'plist', style: 'columns:1' }, b.marked.map(n => $$('li', { text: n }))) : $$('p', { cls: 'note', text: 'Nobody marked yet.' })),
      $$('div', {}, $$('div', { style: 'display:flex;gap:8px;align-items:center' }, status(b.open.length ? (hol && !day.attended.length ? 'info' : isToday ? 'watch' : 'need') : 'ok', 'Not marked'), $$('b', { text: String(b.open.length) })), b.open.length ? $$('ul', { cls: 'plist', style: 'columns:1' }, b.open.map(n => $$('li', { text: n }))) : $$('p', { cls: 'note', text: 'Everyone on the list is marked.' })))); };
  box.append($$('div', { cls: 'grid2e' }, listCard('PHP'), listCard('IOP')));
  box.append($$('p', { cls: 'note', text: '"Marked present" means someone marked the person attended (in the group or at check-in). "Not marked" can mean absent, or not marked yet. A day with no mark gets no charge.' }));
  box.append(foot('From LightningStep’s Attendance page lists for ' + usDate(dt) + ', CrossHope (location 21). Test patients are left out.'));
  if (isToday) APP.timers.push(setInterval(() => { if (document.visibilityState === 'visible' && APP.page === 'today') { CACHE.delete('day:' + pick); route(); } }, 5 * 60e3));
};
