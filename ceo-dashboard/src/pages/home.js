
// ---------- Home ----------
// Loads the attended days and census days for the period and for the month on the chart, plus today's census.
function chartMonthFor(P) { const d = fromIso(P.to); return { from: isoD(monthStart(d)), to: isoD(monthEnd(d)) < isoD(today0()) ? isoD(monthEnd(d)) : isoD(today0()), name: MONTHS[d.getMonth()] }; }
async function periodData(P) {
  const M = chartMonthFor(P); const from = P.from < M.from ? P.from : M.from; const to = P.to > M.to ? P.to : M.to;
  const [att, cen] = await Promise.all([attendedRows(from, to), censusRows(from, to)]);
  return { att, cen, M, S: summarize(att, cen, P.from, P.to, isoD(today0())), SM: summarize(att, cen, M.from, M.to, isoD(today0())) };
}
const progLine = S => S.byProgram.map(r => r.key + ' ' + fmtN(r.att)).join(' · ');
const authExempt = p => /Medicare AR PART B|Medicare Railroad|Private Pay|Scholarship|SOR4|payor not set/i.test(p || '');
function followThrough(now, day, S) {
  const pi = now.filter(r => r.program === 'PHP' || r.program === 'IOP');
  const t = today0(); const left = r => r.authTo ? dayDiff(fromIso(r.authTo), t) : null;
  return {
    authEnd: pi.filter(r => r.authTo && left(r) <= 7).map(r => Object.assign({ left: left(r) }, r)).sort((a, b) => a.left - b.left),
    authNone: pi.filter(r => !r.authTo && !authExempt(r.payor)),
    // 0.3.1 (review): clinic only; the Gaba/Springs homes have their own billing flow
    noPayer: now.filter(r => noPayer(r.payor) && !/gaba|springs/i.test(r.program)),
    todayOpen: day ? (day.enrolled.length && !day.attended.length && !holidayName(isoD(today0()))) : false,
    // LightningStep's enrolled list drops people once they're marked present, so the day's list is both lists together
    todayCounts: day ? { on: new Set(day.enrolled.concat(day.attended).map(r => nameKey(r.name))).size, marked: new Set(day.attended.map(r => nameKey(r.name))).size } : null,
    unmarked: S ? S.unmarked : []
  };
}
function censusSplit(now) { const g = now.filter(r => /gaba|springs/i.test(r.program)).length; return { total: now.length, gaba: g, clinic: now.length - g }; }
function summaryText(P, S, now) {
  const c = censusSplit(now); const top = S.byPayer.slice(0, 5).map(r => r.label + ' ' + r.att).join(', ');
  return ['CrossHope PHP and IOP, ' + P.line + ' (as of ' + usDate(new Date()) + ' ' + time12(new Date()) + '):',
    'Attended days: ' + fmtN(S.attended) + (S.byProgram.length ? ' (' + S.byProgram.map(r => r.key + ' ' + r.att).join(', ') + ')' : '') + ', ' + S.people + ' ' + pl(S.people, 'person', 'people') + '.',
    'Showed up: ' + (S.rate == null ? 'nothing marked yet' : pct(S.rateAtt, S.rateBase) + ' of weekday census days on finished days (' + S.rateAtt + ' of ' + S.rateBase + ')') + '.',
    'No charge yet: ' + fmtN(S.noCharge) + ' attended ' + pl(S.noCharge, 'day', 'days') + '.',
    S.unmarked.length ? 'Weekdays with people on the census and nobody marked: ' + S.unmarked.map(d => shortDate(fromIso(d))).join(', ') + '.' : null,
    S.closed.length ? 'Clinic closed: ' + closedLine(S.closed) + '.' : null,
    'On the clinic census today: ' + c.clinic + ' (plus ' + c.gaba + ' at the Gaba/Springs nursing homes).',
    top ? 'Attended days by payer: ' + top + '.' : null,
    'Source: LightningStep (attended days are days marked present; census days are days admitted).'].filter(Boolean).join('\n');
}
function dayChart(SM, M) {
  const todayIso = isoD(today0());
  const days = weekdaysBetween(M.from, M.to); const crowded = days.length > 13;
  const items = days.map(d => { const a = SM.attByDay[d] || 0, c = SM.cenByDay[d] || 0, dt = fromIso(d), hol = !a && holidayName(d);
    return { a, c, closed: !!hol, warn: !a && !hol && d !== todayIso && c > 0, title: longDate(dt) + ': ' + (hol ? 'clinic closed, ' + hol : a + ' attended, ' + c + ' on the census'),
      top: a ? (crowded ? String(a) : a + '/' + c) : hol ? '' : d === todayIso ? (crowded ? '…' : 'not yet') : (c ? 'none' : ''), x1: DAYS[dt.getDay()].slice(0, 3), x2: String(dt.getDate()) }; });
  return items.length ? columnChart(items, { label: 'Attended and census by weekday, ' + M.name }) : $$('p', { cls: 'note', text: 'No weekdays yet this month.' });
}
RENDER.home = async box => {
  const P = periodRange(APP.period); const todayIso = isoD(today0());
  const [D, now, day] = await Promise.all([periodData(P), censusNow(), isWeekday(today0()) ? attendanceDay(todayIso) : Promise.resolve(null)]);
  const S = D.S; const c = censusSplit(now); const F = followThrough(now, day, S);
  box.append($$('h1', { text: greeting() }), $$('p', { cls: 'sub', text: longDate(today0()) + ' · CrossHope clinic, PHP and IOP · ' + P.line + (S.todayOpen && P.key !== 'yesterday' && P.key !== 'last' ? ' (today not marked yet)' : '') }));
  box.append($$('div', { cls: 'tiles' },
    tile('Attended days', fmtN(S.attended), S.people + ' ' + pl(S.people, 'person', 'people') + (S.byProgram.length ? ' · ' + progLine(S) : ''), true, [cmpSlot('att'), mkSlot('att')]),
    tile('Showed up', S.rate == null ? '—' : pct(S.rateAtt, S.rateBase), S.rate == null ? (S.attended ? 'Counted once today is over' : 'Nothing marked yet') : fmtN(S.rateAtt) + ' of ' + fmtN(S.rateBase) + ' weekday census days, finished days only', false, [cmpSlot('rate'), lsOnly()]),
    tile('No charge yet', fmtN(S.noCharge), 'Attended days with no charge', false, lsOnly()),
    tile('On the clinic census today', fmtN(c.clinic), 'Plus ' + fmtN(c.gaba) + ' at the Gaba/Springs nursing homes', false, [cmpSlot('cen'), lsOnly()])));
  // chart + needs your eye
  const eye = $$('div', { cls: 'eye' }); const item = (kind, word, text, href) => eye.append($$('a', { href }, status(kind, word), $$('span', { text })));
  const holToday = holidayName(todayIso);
  if (holToday && F.todayCounts && !F.todayCounts.marked) item('info', 'Closed', 'Today is ' + holToday + '. The clinic is closed, so today isn’t flagged.', hashFor('today'));
  else if (F.todayCounts && isWeekday(today0())) { const k = F.todayCounts; if (!k.marked && k.on) item(new Date().getHours() >= 14 ? 'need' : 'watch', new Date().getHours() >= 14 ? 'Needs action' : 'Watch', 'Today’s attendance isn’t marked yet. ' + k.on + ' ' + pl(k.on, 'person is', 'people are') + ' on the PHP and IOP list.', hashFor('today')); else if (k.marked < k.on) item('info', 'Today', k.marked + ' of ' + k.on + ' marked so far today.', hashFor('today')); }
  if (S.unmarked.length) item('need', 'Needs action', S.unmarked.length + ' ' + pl(S.unmarked.length, 'weekday', 'weekdays') + ' had people on the census and nobody marked: ' + S.unmarked.map(d => shortDate(fromIso(d))).join(', ') + '. Closed, or not marked.', hashFor('attendance', { p: APP.period }));
  if (S.noCharge) { const top = S.byPayer.filter(r => r.gap).sort((a, b) => b.gap - a.gap)[0]; item('watch', 'Watch', fmtN(S.noCharge) + ' attended ' + pl(S.noCharge, 'day has', 'days have') + ' no charge yet' + (top ? '. Most: ' + top.label + ' (' + top.gap + ')' : '') + '.', hashFor('money', { show: 'noCharge' })); }
  if (F.authEnd.length) item('need', 'Needs action', F.authEnd.length + ' PHP or IOP ' + pl(F.authEnd.length, 'authorization has', 'authorizations have') + ' ended or ' + pl(F.authEnd.length, 'ends', 'end') + ' within 7 days.', hashFor('money', { show: 'authEnd' }));
  if (F.noPayer.length) item('watch', 'Watch', F.noPayer.length + ' ' + pl(F.noPayer.length, 'person', 'people') + ' on today’s clinic census ' + pl(F.noPayer.length, 'has', 'have') + ' no payer set.', hashFor('money', { show: 'noPayer' }));
  if (F.authNone.length) item('watch', 'Watch', F.authNone.length + ' PHP or IOP ' + pl(F.authNone.length, 'patient has', 'patients have') + ' no authorization date on file.', hashFor('money', { show: 'authNone' }));
  const clear = $$('div', { cls: 'it' }, status('ok', 'All clear'), $$('span', { text: 'Nothing needs your eye right now.' }));
  if (!eye.children.length) eye.append(clear);
  box.append($$('div', { cls: 'grid2' },
    $$('section', { cls: 'card' }, $$('div', { cls: 'hrow' }, $$('h2', { text: D.M.name + ', day by day' }), $$('div', { cls: 'legend' }, $$('span', {}, $$('i', { style: 'background:var(--blue)' }), 'Attended'), $$('span', {}, $$('i', { style: 'background:var(--grey)' }), 'On the census'))), dayChart(D.SM, D.M), $$('p', { cls: 'note', text: (weekdaysBetween(D.M.from, D.M.to).length > 13 ? 'Top number: attended. Point at a day to see the census too.' : 'Top number: attended / on the census.') + ' Weekends are left out: nobody attends on a weekend.' + (D.SM.closed.length ? ' Closed: ' + closedLine(D.SM.closed) + '.' : '') })),
    $$('section', { cls: 'card', id: 'ceo-eye' }, $$('h2', { text: 'Needs your eye', style: 'margin-bottom:12px' }), eye)));
  // payer table + quick buttons
  const payRows = S.byPayer;
  box.append($$('div', { cls: 'grid2' },
    $$('section', { cls: 'card' }, $$('h2', { text: P.label + ', by payer', style: 'margin-bottom:12px' }), table(payRows, [
      { h: 'Payer', v: r => r.label, w: '40%' }, { h: 'Attended days', v: r => r.att, r: true }, { h: 'People', v: r => r.ppl, r: true }, { h: 'Charged', v: r => r.chg, r: true },
      { h: 'No charge yet', v: r => r.gap, r: true, render: r => r.gap ? $$('span', { cls: r.gap >= 10 ? 'warn' : '', text: String(r.gap) }) : '0' }],
      { foot: ['Total', S.attended, S.people, S.charged, S.noCharge], empty: 'No attended days in this period yet.' })),
    $$('section', { cls: 'card' }, $$('h2', { text: 'Quick buttons', style: 'margin-bottom:12px' }), $$('div', { cls: 'quick' },
      $$('a', { cls: 'btn main', href: hashFor('attendance', { p: 'yesterday' }) }, 'Yesterday’s attendance'),
      $$('a', { cls: 'btn soft', href: hashFor('attendance', { p: 'month' }) }, 'This month’s attendance'),
      $$('a', { cls: 'btn soft', href: hashFor('attendance', { p: 'last' }) }, 'Last month’s attendance'),
      $$('a', { cls: 'btn soft', href: hashFor('today') }, 'Today’s check-in'),
      $$('button', { cls: 'btn', type: 'button', onclick: async () => toast(await copyText(summaryText(P, S, now)) ? 'Copied. Paste it into an email or Teams. It has no patient names.' : 'Copy didn’t work.') }, svgIcon(ICON.copy, 16), 'Copy summary for email or Teams'),
      $$('a', { cls: 'btn', href: hashFor('board') }, svgIcon(ICON.board, 16), 'Board summary (print or email)'),
      $$('a', { cls: 'btn', href: hashFor('report') }, 'Build a report')))));
  box.append(foot('From LightningStep, CrossHope (location 21), PHP and IOP. Attended days are days marked present (the same rows as LightningStep’s report "Attended Days", report 14). Census days are days admitted. Test patients are left out. Up and down lines compare with the same stretch before; "No charge yet" has none, because older days have had longer to be charged.'));
  attCompare(box, P, () => clinicCompare(c.clinic, null));
  fillMalky(box, P, D, K => { // 0.6.0: what Malky's sheet doesn't agree with yet
    if (!K) return; const add = (n, text) => { if (!n) return; clear.remove(); item('watch', 'Watch', text, hashFor('attendance', { p: APP.period })); };
    add(K.n.missing, fmtN(K.n.missing) + ' attended ' + pl(K.n.missing, 'day isn’t', 'days aren’t') + ' on Malky’s sheet yet (her sheet is entered through ' + shortDate(fromIso(K.through)) + ').');
    add(K.n.extra, fmtN(K.n.extra) + ' PHP or IOP ' + pl(K.n.extra, 'line', 'lines') + ' on Malky’s sheet ' + pl(K.n.extra, 'isn’t', 'aren’t') + ' marked attended in LightningStep.');
  });
};
// 0.4.0 (Abigail: "compared with last month"): the lines under the attendance tiles. A stretch that reaches today
// compares finished days only (through yesterday), so a morning with nothing marked yet doesn't show as a drop.
function attCompare(box, P, extra) {
  const todayIso = isoD(today0()); const fin = finishedPart(P.from, P.to, todayIso);
  const R = fin && priorRange(P.key, fin.from, fin.to);
  fillCompare(box, R ? R.label : extra ? 'a month ago' : null, async () => {
    const W = {};
    if (R) {
      const lo = [R.from, fin.from].sort()[0], hi = [fin.to, R.to].sort()[1];
      const from = isoD(monthStart(fromIso(lo))), to = [isoD(monthEnd(fromIso(hi))), todayIso].sort()[0]; // whole months: the same pieces other pages load
      const [att, cen] = await Promise.all([attendedRows(from, to), censusRows(from, to)]);
      const N = summarize(att, cen, fin.from, fin.to, todayIso), B = summarize(att, cen, R.from, R.to, todayIso);
      const sub = (fin.live ? spanLabel(fin.from, fin.to) + ' vs ' : 'vs ') + R.label;
      W.att = cmpWords(N.attended, B.attended, { good: 'up', sub });
      W.ppl = cmpWords(N.people, B.people, { good: 'up', sub });
      W.rate = N.rate != null && B.rate != null ? cmpWords(N.rate, B.rate, { pts: true, good: 'up', fmt: v => Math.round(100 * v) + '%', sub }) : null;
      W.unm = cmpWords(N.unmarked.length, B.unmarked.length, { good: 'down', sub });
    }
    if (extra) Object.assign(W, await extra());
    return W;
  });
}
// Today's clinic census against the census on the same date last month (LightningStep's census by date range).
async function clinicCompare(nowCount, programs, key) {
  const d = sameMonthDay(today0(), -1), iso = isoD(d);
  const rows = await clinicCensusRows(iso, iso);
  const before = new Set(rows.filter(r => !programs || programs.includes(r.program)).map(r => r.client)).size;
  const W = {}; W[key || 'cen'] = cmpWords(nowCount, before, { good: 'up', sub: 'vs ' + shortDate(d) + ', a month ago' }); return W;
}
