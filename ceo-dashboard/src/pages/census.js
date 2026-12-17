
// ---------- Census and stays: every clinic program, today or any dates, grouped any way (Abigail, 17 Dec 2026) ----------
const CRANGES = [['today', 'Today'], ['week', 'This week'], ['month', 'This month'], ['last', 'Last month'], ['last3', 'Last 3 months'], ['ytd', 'Year to date']];
const CBY = ['program', 'payer', 'ptype', 'referral', 'week', 'month', 'gender', 'age', 'counselor'];
function censusState() {
  const P = APP.params, r0 = P.get('r');
  const st = { r: CRANGES.some(c => c[0] === r0) || r0 === 'dates' ? r0 : 'today', by: CBY.includes(P.get('by')) ? P.get('by') : 'program' };
  const pg = (P.get('pg') || '').split(',').filter(x => CLINIC_PROGRAMS.includes(x)); st.programs = pg.length ? CLINIC_PROGRAMS.filter(p => pg.includes(p)) : CLINIC_PROGRAMS.slice();
  if (st.r === 'dates') { st.from = P.get('from'); st.to = P.get('to'); const ok = s => /^\d{4}-\d{2}-\d{2}$/.test(s || ''); if (!ok(st.from) || !ok(st.to) || st.from > st.to || dayDiff(fromIso(st.to), fromIso(st.from)) > 400) st.r = 'month'; }
  if (st.r !== 'today' && st.r !== 'dates') Object.assign(st, quickRange(st.r));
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
  if (by === 'counselor') return 'Counselor is the primary counselor on the census. ';
  return '';
}

RENDER.census = async box => {
  const st = censusState(); const todayIso = isoD(today0()); const isToday = st.r === 'today';
  const g = CGROUPS[st.by]; const progText = st.programs.length === CLINIC_PROGRAMS.length ? 'All clinic programs' : st.programs.join(', ');
  box.append($$('h1', { text: 'Census and stays' }), $$('p', { cls: 'sub', text: progText + ' at CrossHope · ' + (isToday ? 'on the census right now' : (CRANGES.find(c => c[0] === st.r) || ['', 'Your dates'])[1] + ': ' + rangeLine(st)) + ' · Gaba/Springs nursing homes left out' }));
  box.append(censusControls(st));

  if (isToday) {
    const wk = isoD(addDays(today0(), -6));
    const [now, adm, dc] = await Promise.all([censusNow(), admissions(wk, todayIso), discharges(wk, todayIso)]);
    const rows = now.map(r => ({ client: r.client || r.mrn, program: clinicProgram(r.program), payor: r.payor, referral: r.referral, gender: r.gender, age: r.age, counselor: r.counselor, started: r.started })).filter(r => r.program);
    const S = censusTodayStats(rows, { programs: st.programs, by: st.by, todayIso });
    const inP = r => { const p = clinicProgram(r.program); return p && st.programs.includes(p); };
    const nAdm = adm.filter(inP).length, nDc = dc.filter(inP).length;
    box.append($$('div', { cls: 'tiles mt' },
      tile('On the census now', fmtN(S.people), progCounts(S.byProgram) || 'Nobody in these programs', true),
      tile('Admitted, last 7 days', fmtN(nAdm), shortDate(addDays(today0(), -6)) + ' to today'),
      tile('Discharged, last 7 days', fmtN(nDc), shortDate(addDays(today0(), -6)) + ' to today'),
      tile('Days in care so far', S.daysSoFar == null ? '—' : String(Math.round(S.daysSoFar)), 'Average since program admission, ' + S.daysSoFarN + ' ' + pl(S.daysSoFarN, 'person', 'people'))));
    const cols = [{ h: g.label, v: r => r.label, w: '34%' }, { h: 'People', v: r => r.people, r: true }, { h: 'Share', v: r => r.share, r: true, render: r => Math.round(100 * r.share) + '%' }];
    if (st.by !== 'program') cols.push({ h: 'By program', v: r => r.progText, nw: true });
    const title = 'CrossHope census today (' + usDate(today0()) + ') by ' + g.label.toLowerCase();
    const asRows = () => [[g.label, 'People', 'Share'].concat(st.by !== 'program' ? ['By program'] : [])].concat(S.rows.map(r => [r.label, r.people, { pct: r1(r.share * 100) / 100 }].concat(st.by !== 'program' ? [r.progText] : [])), [['Total', S.people, { pct: 1 }]]);
    box.append($$('div', { cls: 'grid2' },
      $$('section', { cls: 'card' }, $$('div', { cls: 'hrow' }, $$('h2', { text: 'By ' + g.label.toLowerCase() }), exportButtons('CrossHope census today by ' + g.label.toLowerCase() + ' ' + todayIso, title, 'Census', asRows)),
        table(S.rows, cols, { foot: ['Total', fmtN(S.people), '100%'].concat(st.by !== 'program' ? [''] : []), empty: 'Nobody on the census in these programs.', maxH: '560px' }),
        $$('p', { cls: 'note', text: groupNote(st.by, S.rows) + 'People are counted once in the total. The files hold counts only, no patient names.' })),
      $$('section', { cls: 'card' }, $$('h2', { text: 'Share of today’s census' }), hbars(S.rows.slice(0, 12).map(r => [r.label, r.people])))));
    box.append(foot('Census from LightningStep’s census list.'));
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
    tile('Average daily census', dec1(S.adc), fmtN(S.days) + ' census days over ' + S.nDays + ' ' + pl(S.nDays, 'day', 'days'), true),
    tile('People served', fmtN(S.people), progCounts(peopleBy) || 'Nobody in these programs'),
    tile('Average people per week', dec1(S.perWeek.avg), partW),
    tile('Average people per month', dec1(S.perMonth.avg), partM)));
  box.append($$('div', { cls: 'tiles mt' },
    tile('Average stay', T.avg == null ? '—' : days1(T.avg), T.counted ? T.counted + ' ' + pl(T.counted, 'discharge', 'discharges') + ' · whole stay ' + days1(T.whole.avg) : 'Nobody discharged in these dates'),
    tile('Admissions', fmtN(admP.length), progCounts(admBy) || 'None in these dates'),
    tile('Discharges', fmtN(T.discharges), T.sameDay ? T.sameDay + ' same-day ' + pl(T.sameDay, 'stay', 'stays') + ' left out of the average' : 'By type below'),
    tile('Attendance rate', AR && AR.rate != null ? Math.round(100 * AR.rate) + '%' : '—', AR ? (groupProgs.join(' and ') + ': ' + fmtN(AR.attended) + ' attended of ' + fmtN(AR.rateBase) + ' weekday census days') : 'Only PHP and IOP have group attendance')));

  // census grouped
  const ra = st.by === 'week' || st.by === 'month';
  const cols = [{ h: g.label, v: r => ra ? r.key : r.label, render: r => r.label, w: '30%' }, { h: 'People', v: r => r.people, r: true }, { h: 'Census days', v: r => r.days, r: true }, { h: 'Avg daily census', v: r => r.adc, r: true, render: r => dec1(r.adc) }, { h: 'Share', v: r => r.share, r: true, render: r => Math.round(100 * r.share) + '%' }];
  if (st.by !== 'program') cols.push({ h: 'By program (people)', v: r => r.progText, nw: true });
  const title = 'CrossHope census ' + rangeLine(st) + ' by ' + g.label.toLowerCase() + ' (' + progText + ')';
  const keyRows = () => [[], ['Key numbers'], ['Average daily census', r1(S.adc)], ['People served', S.people], ['Average people per week', r1(S.perWeek.avg)], ['Average people per month', r1(S.perMonth.avg)], ['Average stay (days)', T.avg == null ? '' : r1(T.avg)], ['Average whole stay (days)', T.whole.avg == null ? '' : r1(T.whole.avg)], ['Admissions', admP.length], ['Discharges', T.discharges], ['Attendance rate (' + (groupProgs.join(' and ') || 'none') + ')', AR && AR.rate != null ? { pct: Math.round(100 * AR.rate) / 100 } : '']];
  const asRows = () => [[g.label, 'People', 'Census days', 'Avg daily census', 'Share'].concat(st.by !== 'program' ? ['By program (people)'] : [])]
    .concat(S.rows.map(r => [r.label, r.people, r.days, r1(r.adc), { pct: r1(r.share * 100) / 100 }].concat(st.by !== 'program' ? [r.progText] : [])), [['Total', S.people, S.days, r1(S.adc), { pct: 1 }]], keyRows());
  const fname = 'CrossHope census by ' + g.label.toLowerCase() + ' ' + st.from + ' to ' + S.to;
  const chart = ra ? columnChart(S.rows.map(r => ({ a: r.adc, top: dec1(r.adc), x1: st.by === 'week' ? shortDate(fromIso(r.key)) : MONTHS[fromIso(r.key + '-01').getMonth()].slice(0, 3), x2: r.people + ' ' + pl(r.people, 'person', 'people'), title: r.label + ': average daily census ' + dec1(r.adc) + ', ' + r.people + ' people' })), { wide: S.rows.length <= 8, label: 'Average daily census by ' + st.by })
    : hbars(S.rows.slice(0, 12).map(r => [r.label, r.days]));
  box.append($$('div', { cls: 'grid2' },
    $$('section', { cls: 'card' }, $$('div', { cls: 'hrow' }, $$('h2', { text: 'Census by ' + g.label.toLowerCase() }), exportButtons(fname, title, 'Census', asRows)),
      table(S.rows, cols, { foot: ['Total', fmtN(S.people), fmtN(S.days), dec1(S.adc), '100%'].concat(st.by !== 'program' ? [''] : []), empty: 'Nobody on the census in these dates and programs.', maxH: '560px' }),
      $$('p', { cls: 'note', text: groupNote(st.by, S.rows) + 'Average daily census is census days divided by calendar days' + (ra ? ' in that ' + st.by : '') + '. People are counted once in the total even when they show in more than one row. The files hold counts only, no patient names.' })),
    $$('section', { cls: 'card' }, $$('h2', { text: ra ? 'Average daily census by ' + st.by : 'Census days by ' + g.label.toLowerCase() }), chart)));

  // length of stay
  const stayRows = st.programs.map(p => Object.assign({ prog: p }, T.byProgram[p])).filter(r => r.n);
  const stayCols = [{ h: 'Program', v: r => r.prog, w: '34%' }, { h: 'Discharges', v: r => r.n, r: true }, { h: 'Average stay', v: r => r.avg || 0, r: true, render: r => days1(r.avg) }, { h: 'Middle stay', v: r => r.median || 0, r: true, render: r => days1(r.median) }];
  const types = Object.entries(T.types).sort((a, b) => b[1] - a[1]);
  box.append($$('div', { cls: 'grid2' },
    $$('section', { cls: 'card' }, $$('h2', { text: 'Length of stay' }),
      table(stayRows, stayCols, { foot: ['All picked programs', fmtN(T.discharges), days1(T.avg), days1(T.median)], empty: 'Nobody discharged in these dates.' }),
      $$('p', { cls: 'note', text: 'Whole stay, with moves to another level of care joined (like PHP then IOP): ' + days1(T.whole.avg) + ' on average over ' + T.whole.n + ' ' + pl(T.whole.n, 'stay', 'stays') + (T.whole.joined ? ', ' + T.whole.joined + ' of them joined' : '') + '.' }),
      $$('p', { cls: 'note', text: 'Stay is days from admission to discharge, for people discharged in these dates. "Middle stay" is the median: half stayed longer, half shorter.' + (T.sameDay ? ' ' + T.sameDay + ' same-day ' + pl(T.sameDay, 'stay is', 'stays are') + ' left out of the averages (admitted and discharged the same day, usually a correction).' : '') })),
    $$('section', { cls: 'card' }, $$('h2', { text: 'How people left' }), types.length ? hbars(types) : $$('p', { cls: 'note', text: 'Nobody discharged in these dates.' }))));
  box.append(foot('Census from LightningStep’s census by date range; stays from its discharge list.'));
};
