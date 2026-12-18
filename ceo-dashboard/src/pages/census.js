
// ---------- Census and stays: every clinic program, today or any dates, grouped any way (Abigail, 17 Dec 2026) ----------
const CRANGES = [['today', 'Today'], ['week', 'This week'], ['month', 'This month'], ['last', 'Last month'], ['last3', 'Last 3 months'], ['ytd', 'Year to date']];
const CBY = ['program', 'payer', 'ptype', 'referral', 'week', 'month', 'gender', 'age', 'counselor'];
function censusState() {
  const P = APP.params, r0 = P.get('r');
  const st = { r: CRANGES.some(c => c[0] === r0) || r0 === 'dates' ? r0 : 'today', by: CBY.includes(P.get('by')) ? P.get('by') : 'program' };
  const pg = (P.get('pg') || '').split(',').filter(x => CLINIC_PROGRAMS.includes(x)); st.programs = pg.length ? CLINIC_PROGRAMS.filter(p => pg.includes(p)) : CLINIC_PROGRAMS.slice();
  if (st.r === 'dates') { st.from = P.get('from'); st.to = P.get('to'); const ok = s => /^\d{4}-\d{2}-\d{2}$/.test(s || ''); if (!ok(st.from) || !ok(st.to) || st.from > st.to || dayDiff(fromIso(st.to), fromIso(st.from)) > 400) st.r = 'month'; }
  if (st.r !== 'today' && st.r !== 'dates') Object.assign(st, quickRange(st.r));
  if (st.to && st.to > isoD(today0())) st.to = isoD(today0()); // nothing after today is counted, so it isn't shown either
  const g = CGROUPS[st.by]; if ((st.r === 'today' && g.range) || (st.r !== 'today' && g.today)) st.by = 'program';
  return st;
}
function censusParams(st, ch) { const s = Object.assign({}, st, ch); const o = { r: s.r, by: s.by }; if (s.programs.length !== CLINIC_PROGRAMS.length) o.pg = s.programs.join(','); if (s.r === 'dates') { o.from = s.from; o.to = s.to; } return o; }
const rangeLine = st => shortDate(fromIso(st.from)) + (st.from === st.to ? '' : ' to ' + shortDate(fromIso(st.to))) + (fromIso(st.to).getFullYear() !== new Date().getFullYear() || fromIso(st.from).getFullYear() !== fromIso(st.to).getFullYear() ? ', ' + fromIso(st.to).getFullYear() : '');

function censusControls(st) {
  const pills = (list, cur, f, label) => $$('div', { cls: 'pills', role: 'group', 'aria-label': label }, list.map(([k, l]) => $$('button', { type: 'button', 'aria-pressed': String(k === cur), text: l, onclick: () => f(k) })));
  const fromI = $$('input', { type: 'date', value: st.from || isoD(monthStart(today0())), max: isoD(today0()), 'aria-label': 'From' }), toI = $$('input', { type: 'date', value: st.to || isoD(today0()), max: isoD(today0()), 'aria-label': 'To' });
  const pick = $$('div', { style: 'display:' + (st.r === 'dates' ? 'flex' : 'none') + ';gap:8px;flex-wrap:wrap;align-items:flex-end;margin-top:4px' }, $$('label', { cls: 'f' }, 'From', fromI), $$('label', { cls: 'f' }, 'To', toI),
    $$('button', { cls: 'btn small main', type: 'button', text: 'Show', onclick: () => {
      if (!fromI.value || !toI.value || fromI.value > toI.value) { toast('Pick a From date on or before the To date.'); return; }
      if (dayDiff(fromIso(toI.value), fromIso(fromI.value)) > 400) { toast('Pick 13 months or less at a time.'); return; }
      go('census', censusParams(st, { r: 'dates', from: fromI.value, to: toI.value })); } }));
  const when = pills(CRANGES.concat([['dates', 'Pick dates']]), st.r, k => { if (k === 'dates') { pick.style.display = 'flex'; fromI.focus(); return; } go('census', censusParams(st, { r: k })); }, 'Dates');
  const progs = $$('div', { cls: 'pills', role: 'group', 'aria-label': 'Programs' }, CLINIC_PROGRAMS.map(p => $$('button', { type: 'button', 'aria-pressed': String(st.programs.includes(p)), text: p, onclick: () => {
    const next = st.programs.includes(p) ? st.programs.filter(x => x !== p) : CLINIC_PROGRAMS.filter(x => x === p || st.programs.includes(x));
    if (!next.length) { toast('Keep at least one program.'); return; } go('census', censusParams(st, { programs: next })); } })),
    st.programs.length < CLINIC_PROGRAMS.length ? $$('button', { type: 'button', cls: 'all', text: 'All', onclick: () => go('census', censusParams(st, { programs: CLINIC_PROGRAMS.slice() })) }) : null);
  const byList = CBY.filter(k => st.r === 'today' ? !CGROUPS[k].range : !CGROUPS[k].today).map(k => [k, CGROUPS[k].label]);
  const by = pills(byList, st.by, k => go('census', censusParams(st, { by: k })), 'Group by');
  return $$('section', { cls: 'card' }, $$('div', { cls: 'form' },
    $$('div', { cls: 'grp' }, $$('span', { cls: 'h', text: 'Dates' }), when, pick),
    $$('div', { cls: 'grp' }, $$('span', { cls: 'h', text: 'Programs' }), progs, $$('p', { cls: 'note', style: 'margin:0', text: 'Clinic programs only. "IOP. 1" and "PHP." count with IOP and PHP.' })),
    $$('div', { cls: 'grp' }, $$('span', { cls: 'h', text: 'Group by' }), by)));
}
function exportButtons(fname, title, sheet, asRows) {
  const plain = () => asRows().map(r => r.map(v => v && typeof v === 'object' ? Math.round(100 * v.pct) + '%' : v));
  return $$('div', { cls: 'noprint', style: 'display:flex;gap:8px;flex-wrap:wrap' },
    $$('button', { cls: 'btn small', type: 'button', text: 'Excel', onclick: () => download(fname + '.xlsx', xlsxBytes(sheet, asRows(), title), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet') }),
    $$('button', { cls: 'btn small', type: 'button', text: 'CSV', onclick: () => download(fname + '.csv', csvText(plain()), 'text/csv;charset=utf-8') }),
    $$('button', { cls: 'btn small', type: 'button', text: 'Copy', onclick: async () => toast(await copyText(title + '\n' + plain().map(r => r.join('\t')).join('\n')) ? 'Copied. Paste it into Excel, an email or Teams.' : 'Copy didn’t work.') }),
    $$('button', { cls: 'btn small', type: 'button', text: 'Print', onclick: () => window.print() }));
}
const r1 = n => Math.round(n * 10) / 10;
function groupNote(by, rows) {
  const none = by === 'referral' && rows ? rows.find(r => r.key === 'Not recorded') : null;
  const tot = rows ? rows.reduce((s, r) => s + (r.days != null ? r.days : r.people), 0) : 0;
  if (none && tot && (none.days != null ? none.days : none.people) / tot > 0.5) return 'Referral source is from each person’s latest admission; ' + Math.round(100 * (none.days != null ? none.days : none.people) / tot) + '% have none recorded in LightningStep. ';
  if (by === 'ptype') return 'Payer type is grouped from the payer’s name: Medicaid PASSE is CareSource and Arkansas Total Care. ';
  if (by === 'referral') return 'Referral source is from each person’s latest admission. ';
  if (by === 'counselor') return rows && rows.length === 1 && /unassigned|not assigned/i.test(rows[0].key) ? 'Nobody has a primary counselor set in LightningStep yet, so everyone shows as ' + rows[0].key + '. ' : 'Counselor is the primary counselor on the census. ';
  return '';
}

// Day programs (PHP, IOP) and long-running ones (OP, OBOT/OP) are kept apart: one blended average would mean nothing.
function soFarTile(S, progs) {
  const day = progs.filter(p => p === 'PHP' || p === 'IOP'), lead = day.length ? day : progs;
  let n = 0, sum = 0; lead.forEach(p => { const b = S.soFarBy[p]; if (b && b.avg != null) { n += b.n; sum += b.avg * b.n; } });
  const rest = progs.filter(p => lead.indexOf(p) < 0 && S.soFarBy[p] && S.soFarBy[p].avg != null).map(p => p + ' ' + Math.round(S.soFarBy[p].avg));
  return tile('Days in care so far' + (day.length && day.length < progs.length ? ', ' + day.join(' and ') : ''), n ? String(Math.round(sum / n)) : '—', 'Average since program admission' + (rest.length ? ' · ' + rest.join(' · ') + ' days' : ', ' + n + ' ' + pl(n, 'person', 'people')));
}
function stayTile(T, progs, extra) {
  const day = progs.filter(p => p === 'PHP' || p === 'IOP'), lead = day.length ? day : progs, A = stayAvgFor(T, lead);
  const rest = progs.filter(p => lead.indexOf(p) < 0 && T.byProgram[p] && T.byProgram[p].avg != null).map(p => p + ' ' + Math.round(T.byProgram[p].avg));
  return tile('Average stay' + (day.length && day.length < progs.length ? ', ' + day.join(' and ') : ''), A.avg == null ? '—' : days1(A.avg), A.n ? A.n + ' ' + pl(A.n, 'discharge', 'discharges') + (rest.length ? ' · ' + rest.join(' · ') + ' days' : '') : 'Nobody discharged in these dates', false, extra);
}
RENDER.census = async box => {
  const st = censusState(); const todayIso = isoD(today0()); const isToday = st.r === 'today';
  const g = CGROUPS[st.by]; const progText = st.programs.length === CLINIC_PROGRAMS.length ? 'All clinic programs' : st.programs.join(', ');
  box.append($$('h1', {}, 'Census and stays', lsOnlyChip()), $$('p', { cls: 'sub', text: progText + ' at CrossHope · ' + (isToday ? 'on the census right now' : (CRANGES.find(c => c[0] === st.r) || ['', 'Your dates'])[1] + ': ' + rangeLine(st)) + ' · Gaba/Springs nursing homes left out' }));
  box.append(censusControls(st));

  if (isToday) {
    const wk = isoD(addDays(today0(), -6));
    const [now, adm, dc] = await Promise.all([censusNow(), admissions(wk, todayIso), discharges(wk, todayIso)]);
    const rows = now.map(r => ({ client: r.client || r.mrn, program: clinicProgram(r.program), payor: r.payor, referral: r.referral, gender: r.gender, age: r.age, counselor: r.counselor, started: r.started })).filter(r => r.program);
    const S = censusTodayStats(rows, { programs: st.programs, by: st.by, todayIso });
    const inP = r => { const p = clinicProgram(r.program); return p && st.programs.includes(p); };
    const nAdm = adm.filter(inP).length, nDc = dc.filter(inP).length;
    box.append($$('div', { cls: 'tiles mt' },
      tile('On the census now', fmtN(S.people), progCounts(S.byProgram) || 'Nobody in these programs', true, cmpSlot('now')),
      tile('Admitted, last 7 days', fmtN(nAdm), shortDate(addDays(today0(), -6)) + ' to today', false, cmpSlot('adm7')),
      tile('Discharged, last 7 days', fmtN(nDc), shortDate(addDays(today0(), -6)) + ' to today', false, cmpSlot('dc7')),
      soFarTile(S, st.programs)));
    const cols = [{ h: g.label, v: r => r.label, w: '34%' }, { h: 'People', v: r => r.people, r: true }, { h: 'Share', v: r => r.share, r: true, render: r => Math.round(100 * r.share) + '%' }];
    if (st.by !== 'program') cols.push({ h: 'By program', v: r => r.progText });
    const title = 'CrossHope census today (' + usDate(today0()) + ') by ' + g.label.toLowerCase();
    const asRows = () => [[g.label, 'People', 'Share'].concat(st.by !== 'program' ? ['By program'] : [])].concat(S.rows.map(r => [r.label, r.people, { pct: r1(r.share * 100) / 100 }].concat(st.by !== 'program' ? [r.progText] : [])), [['Total', S.people, { pct: 1 }]]);
    box.append($$('div', { cls: 'grid2' },
      $$('section', { cls: 'card' }, $$('div', { cls: 'hrow' }, $$('h2', { text: 'By ' + g.label.toLowerCase() }), exportButtons('CrossHope census today by ' + g.label.toLowerCase() + ' ' + todayIso, title, 'Census', asRows)),
        table(S.rows, cols, { foot: ['Total', fmtN(S.people), '100%'].concat(st.by !== 'program' ? [''] : []), empty: 'Nobody on the census in these programs.', maxH: '560px' }),
        $$('p', { cls: 'note', text: groupNote(st.by, S.rows) + 'People are counted once in the total. The files hold counts only, no patient names.' })),
      $$('section', { cls: 'card' }, $$('h2', { text: 'Share of today’s census' }), hbars(S.rows.slice(0, 12).map(r => [r.label, r.people])))));
    box.append(foot('Census from LightningStep’s census list. Up and down lines: the census on the same date last month, and the 7 days before.'));
    // 0.4.0: compared with a month ago (census) and the 7 days before (admitted, discharged)
    const b0 = addDays(today0(), -13), b1 = addDays(today0(), -7);
    fillCompare(box, 'a month ago', async () => {
      const [W, admB, dcB] = await Promise.all([clinicCompare(S.people, st.programs, 'now'), admissions(isoD(b0), isoD(b1)), discharges(isoD(b0), isoD(b1))]);
      const sub = 'vs ' + spanLabel(isoD(b0), isoD(b1));
      W.adm7 = cmpWords(nAdm, admB.filter(inP).length, { good: 'up', sub });
      W.dc7 = cmpWords(nDc, dcB.filter(inP).length, { sub });
      return W;
    });
    return;
  }

  const lookback = isoD(addDays(fromIso(st.from), -400));
  const hasGroups = st.programs.includes('PHP') || st.programs.includes('IOP');
  const [cen, dcs, adm, refs, att] = await Promise.all([
    clinicCensusRows(st.from, st.to), discharges(lookback, st.to), admissions(st.from, st.to),
    st.by === 'referral' ? referralByClient(st.to) : Promise.resolve(null),
    hasGroups ? Promise.all([attendedRows(st.from, st.to), censusRows(st.from, st.to)]) : Promise.resolve(null)]);
  const rows = refs ? cen.map(r => Object.assign({}, r, { referral: refs.get(r.client) || '' })) : cen;
  const S = censusStats(rows, { from: st.from, to: st.to, programs: st.programs, by: st.by, todayIso });
  const T = stayStats(dcs, { from: st.from, to: st.to, programs: st.programs });
  const inP = r => { const p = clinicProgram(r.program); return p && st.programs.includes(p); };
  const admP = adm.filter(inP); const admBy = {}; admP.forEach(r => { const p = clinicProgram(r.program); admBy[p] = (admBy[p] || 0) + 1; });
  const groupProgs = ['PHP', 'IOP'].filter(p => st.programs.includes(p));
  // attendance rate, same rule as the Attendance page: attended days / census days on weekdays that have marks
  const AR = att ? summarize(att[0].filter(r => groupProgs.includes(r.program)), att[1].filter(r => groupProgs.includes(r.program)), st.from, st.to, todayIso) : null;
  const peopleBy = {}; Object.keys(S.byProgram).forEach(p => { peopleBy[p] = S.byProgram[p].people; });
  const partW = S.perWeek.partial ? 'Part of one week (no whole week in these dates)' : 'Over ' + S.perWeek.n + ' whole ' + pl(S.perWeek.n, 'week', 'weeks') + ', Monday to Sunday';
  const partM = S.perMonth.partial ? 'Part of a month (no whole month in these dates)' : 'Over ' + S.perMonth.n + ' whole ' + pl(S.perMonth.n, 'month', 'months');
  box.append($$('div', { cls: 'tiles mt' },
    tile('Average daily census', dec1(S.adc), fmtN(S.days) + ' census days over ' + S.nDays + ' ' + pl(S.nDays, 'day', 'days'), true, cmpSlot('adc')),
    tile('People served', fmtN(S.people), progCounts(peopleBy) || 'Nobody in these programs', false, cmpSlot('ppl')),
    tile('Average people per week', dec1(S.perWeek.avg), partW, false, cmpSlot('pw')),
    tile('Average people per month', dec1(S.perMonth.avg), partM, false, cmpSlot('pm'))));
  box.append($$('div', { cls: 'tiles mt' },
    stayTile(T, st.programs, cmpSlot('stay')),
    tile('New admissions', fmtN(admP.length), progCounts(admBy) || 'None in these dates', false, cmpSlot('adm')),
    tile('Discharges', fmtN(T.discharges), T.sameDay ? T.sameDay + ' same-day ' + pl(T.sameDay, 'stay', 'stays') + ' left out of the average' : 'By type below', false, cmpSlot('dc')),
    tile('Attendance rate', AR && AR.rate != null ? Math.round(100 * AR.rate) + '%' : '—', AR ? (groupProgs.join(' and ') + ': ' + fmtN(AR.rateAtt) + ' of ' + fmtN(AR.rateBase) + ' weekday census days' + (AR.unmarked.length ? '. ' + AR.unmarked.length + ' ' + pl(AR.unmarked.length, 'weekday', 'weekdays') + ' nobody marked ' + pl(AR.unmarked.length, 'is', 'are') + ' left out' : '')) : 'Only PHP and IOP have group attendance', false, AR ? cmpSlot('rate') : null)));

  // census grouped
  const ra = st.by === 'week' || st.by === 'month';
  const cols = [{ h: g.label, v: r => ra ? r.key : r.label, render: r => r.label, w: '24%' }, { h: 'People', v: r => r.people, r: true }, { h: 'Census days', v: r => r.days, r: true }, { h: 'Avg daily census', v: r => r.adc, r: true, render: r => dec1(r.adc) }].concat(ra ? [] : [{ h: 'Share', v: r => r.share, r: true, render: r => Math.round(100 * r.share) + '%' }]);
  if (st.by !== 'program') cols.push({ h: 'By program (people)', v: r => r.progText });
  const title = 'CrossHope census ' + rangeLine(st) + ' by ' + g.label.toLowerCase() + ' (' + progText + ')';
  const keyRows = () => [[], ['Key numbers'], ['Average daily census', r1(S.adc)], ['People served', S.people], ['Average people per week', r1(S.perWeek.avg)], ['Average people per month', r1(S.perMonth.avg)], ].concat(st.programs.filter(p => T.byProgram[p] && T.byProgram[p].avg != null).map(p => ['Average stay, ' + p + ' (days)', r1(T.byProgram[p].avg)]), [ ['New admissions (moves between programs not counted)', admP.length], ['Discharges', T.discharges], ['Attendance rate (' + (groupProgs.join(' and ') || 'none') + ')', AR && AR.rate != null ? { pct: Math.round(100 * AR.rate) / 100 } : ''], ['Weekdays nobody marked (left out of the rate)', AR ? AR.unmarked.length : '']]);
  const asRows = () => [[g.label, 'People', 'Census days', 'Avg daily census'].concat(ra ? [] : ['Share'], st.by !== 'program' ? ['By program (people)'] : [])]
    .concat(S.rows.map(r => [r.label, r.people, r.days, r1(r.adc)].concat(ra ? [] : [{ pct: r1(r.share * 100) / 100 }], st.by !== 'program' ? [r.progText] : [])), [['Total', S.people, S.days, r1(S.adc)].concat(ra ? [] : [{ pct: 1 }])], keyRows());
  const fname = 'CrossHope census by ' + g.label.toLowerCase() + ' ' + st.from + ' to ' + S.to;
  const chart = ra ? columnChart(S.rows.map(r => ({ a: r.adc, top: dec1(r.adc), x1: st.by === 'week' ? shortDate(fromIso(r.key)) : MONTHS[fromIso(r.key + '-01').getMonth()].slice(0, 3), x2: r.people + ' ' + pl(r.people, 'person', 'people'), title: r.label + ': average daily census ' + dec1(r.adc) + ', ' + r.people + ' people' })), { wide: S.rows.length <= 8, label: 'Average daily census by ' + st.by })
    : hbars(S.rows.slice(0, 12).map(r => [r.label, r.days]));
  box.append($$('div', { cls: 'grid2' },
    $$('section', { cls: 'card' }, $$('div', { cls: 'hrow' }, $$('h2', { text: 'Census by ' + g.label.toLowerCase() }), exportButtons(fname, title, 'Census', asRows)),
      table(S.rows, cols, { foot: ['Total', fmtN(S.people), fmtN(S.days), dec1(S.adc)].concat(ra ? [] : ['100%'], st.by !== 'program' ? [''] : []), empty: 'Nobody on the census in these dates and programs.', maxH: '560px' }),
      $$('p', { cls: 'note', text: groupNote(st.by, S.rows) + 'Average daily census is census days divided by calendar days' + (ra ? ' in that ' + st.by : '') + '. People are counted once in the total even when they show in more than one row. The files hold counts only, no patient names.' })),
    $$('section', { cls: 'card' }, $$('h2', { text: ra ? 'Average daily census by ' + st.by : 'Census days by ' + g.label.toLowerCase() }), chart)));

  // length of stay
  const stayRows = st.programs.map(p => Object.assign({ prog: p }, T.byProgram[p])).filter(r => r.n);
  const stayCols = [{ h: 'Program', v: r => r.prog, w: '34%' }, { h: 'Discharges', v: r => r.n, r: true }, { h: 'Average stay', v: r => r.avg || 0, r: true, render: r => days1(r.avg) }, { h: 'Middle stay', v: r => r.median || 0, r: true, render: r => days1(r.median) }];
  const types = Object.entries(T.types).sort((a, b) => b[1] - a[1]);
  box.append($$('div', { cls: 'grid2' },
    $$('section', { cls: 'card' }, $$('h2', { text: 'Length of stay' }),
      table(stayRows, stayCols, { foot: ['All picked programs', fmtN(T.discharges), days1(T.avg), days1(T.median)], empty: 'Nobody discharged in these dates.' }),
      $$('p', { cls: 'note', text: 'Stay is days from admission to discharge, for people discharged in these dates. "Middle stay" is the median: half stayed longer, half shorter.' + (T.sameDay ? ' ' + T.sameDay + ' same-day ' + pl(T.sameDay, 'stay is', 'stays are') + ' left out of the averages (admitted and discharged the same day, usually a correction).' : '') })),
    $$('section', { cls: 'card' }, $$('h2', { text: 'How people left' }), types.length ? hbars(types) : $$('p', { cls: 'note', text: 'Nobody discharged in these dates.' }))));
  box.append(foot('Census from LightningStep’s census by date range; stays from its discharge list. New admissions leave out moves between programs (PHP to IOP and the like), which LightningStep records as an admission too.' + (priorRange(st.r, st.from, st.to) ? ' Up and down lines compare with the same stretch before.' : ' Year to date and dates over 3 months have no up and down lines: there is no CrossHope history in LightningStep from before 2026 to compare with.')));
  // 0.4.0 (Abigail: "compared with last month"): the same stretch before, for every tile
  const R = priorRange(st.r, st.from, st.to);
  fillCompare(box, R && R.label, async () => {
    const lo = isoD(monthStart(fromIso(R.from))), hi = [isoD(monthEnd(fromIso(R.to))), todayIso].sort()[0]; // whole months: the same pieces other pages load
    const fin = finishedPart(st.from, st.to, todayIso), RA = fin && hasGroups ? priorRange(st.r, fin.from, fin.to) : null;
    const [cenB, admB, attB] = await Promise.all([clinicCensusRows(lo, hi), admissions(R.from, R.to),
      RA ? Promise.all([attendedRows(isoD(monthStart(fromIso(RA.from))), [isoD(monthEnd(fromIso(RA.to))), todayIso].sort()[0]), censusRows(isoD(monthStart(fromIso(RA.from))), [isoD(monthEnd(fromIso(RA.to))), todayIso].sort()[0])]) : Promise.resolve(null)]);
    const SB = censusStats(cenB, { from: R.from, to: R.to, programs: st.programs, by: 'program', todayIso });
    const TB = stayStats(dcs, { from: R.from, to: R.to, programs: st.programs });
    const lead = st.programs.filter(p => p === 'PHP' || p === 'IOP'), stayP = lead.length ? lead : st.programs;
    const sub = 'vs ' + R.label, d1 = { dec: true, fmt: dec1, sub };
    const W = {
      adc: cmpWords(S.adc, SB.adc, Object.assign({ good: 'up' }, d1)), ppl: cmpWords(S.people, SB.people, { good: 'up', sub }),
      pw: cmpWords(S.perWeek.avg, SB.perWeek.avg, Object.assign({ good: 'up' }, d1)), pm: S.perMonth.partial || SB.perMonth.partial ? null : cmpWords(S.perMonth.avg, SB.perMonth.avg, Object.assign({ good: 'up' }, d1)), // part of a month is just people served again
      stay: cmpWords(stayAvgFor(T, stayP).avg, stayAvgFor(TB, stayP).avg, { dec: true, fmt: v => dec1(v) + ' days', sub }),
      adm: cmpWords(admP.length, admB.filter(inP).length, { good: 'up', sub }), dc: cmpWords(T.discharges, TB.discharges, { sub })
    };
    if (RA && attB && AR) {
      const N = summarize(att[0].filter(r => groupProgs.includes(r.program)), att[1].filter(r => groupProgs.includes(r.program)), fin.from, fin.to, todayIso);
      const B = summarize(attB[0].filter(r => groupProgs.includes(r.program)), attB[1].filter(r => groupProgs.includes(r.program)), RA.from, RA.to, todayIso);
      if (N.rate != null && B.rate != null) W.rate = cmpWords(N.rate, B.rate, { pts: true, good: 'up', fmt: v => Math.round(100 * v) + '%', sub: (fin.live ? spanLabel(fin.from, fin.to) + ' vs ' : 'vs ') + RA.label });
    }
    return W;
  });
};
