
// ---------- Attendance (PHP and IOP) ----------
const SCOPES = { all: ['All programs', () => true], clinic: ['Clinic only', r => !/gaba|springs/i.test(r.program)], gaba: ['Gaba/Springs only', r => /gaba|springs/i.test(r.program)], pi: ['PHP and IOP only', r => r.program === 'PHP' || r.program === 'IOP'] };
function payerMixCard(now) {
  const sel = $$('select', { 'aria-label': 'Which programs', style: 'font-size:13px;padding:6px 8px;border:1px solid var(--line2);border-radius:8px;min-height:36px' }, Object.entries(SCOPES).map(([k, v]) => $$('option', { value: k, text: v[0] })));
  const holder = $$('div', { style: 'margin-top:12px' });
  const draw = () => { holder.innerHTML = ''; const L = now.filter(SCOPES[sel.value][1]); const m = {}; L.forEach(r => { const k = payerLabel(r.payor); m[k] = (m[k] || 0) + 1; });
    const rows = Object.entries(m).map(([k, v]) => ({ k, v })).sort((a, b) => b.v - a.v);
    holder.append(table(rows, [{ h: 'Primary payer', v: r => r.k, w: '60%', render: r => r.k === 'No payer set' ? $$('span', { cls: 'warn', text: r.k }) : r.k }, { h: 'People', v: r => r.v, r: true }, { h: 'Share', v: r => r.v, r: true, render: r => pct(r.v, L.length) }], { foot: ['Total', L.length, L.length ? '100%' : ''], maxH: '420px' })); };
  sel.addEventListener('change', draw); draw();
  return $$('section', { cls: 'card' }, $$('div', { cls: 'hrow', style: 'margin-bottom:0' }, $$('h2', { text: 'Payer mix, today’s census' }), $$('label', { style: 'font-size:13px;color:var(--text2);display:flex;gap:6px;align-items:center' }, 'Show', sel)), holder);
}
function censusCard(now) {
  const c = censusSplit(now); const by = {}; now.forEach(r => { by[r.program || '(none)'] = (by[r.program || '(none)'] || 0) + 1; });
  const pairs = Object.entries(by).sort((a, b) => b[1] - a[1]).map(([k, v]) => [/gaba|springs/i.test(k) ? 'Gaba/Springs' : k, v]);
  return $$('section', { cls: 'card' }, $$('h2', { text: 'On the census today: ' + fmtN(c.total) }), $$('p', { cls: 'note', style: 'margin:2px 0 14px', text: c.clinic + ' clinic · ' + c.gaba + ' Gaba/Springs nursing homes' }), hbars(pairs));
}
function trendMonths() { const t = today0(); const out = []; for (let i = 5; i >= 0; i--) { const s = new Date(t.getFullYear(), t.getMonth() - i, 1); const e = i === 0 ? t : monthEnd(s); out.push({ from: isoD(s), to: isoD(e), name: MONTHS[s.getMonth()], short: MONTHS[s.getMonth()].slice(0, 3), year: s.getFullYear(), current: i === 0 }); } return out; }
function trendCard() {
  const body = $$('div', {}, loadingBox('Loading 6 months from LightningStep…'));
  const card = $$('section', { cls: 'card mt' }, $$('div', { cls: 'hrow' }, $$('h2', { text: 'Last 6 months' }), $$('div', { cls: 'legend' }, $$('span', {}, $$('i', { style: 'background:var(--blue)' }), 'Attended days'), $$('span', {}, $$('i', { style: 'background:var(--grey)' }), 'Census days'))), body);
  const months = trendMonths(); const myRoute = ROUTE_N;
  Promise.all([attendedRows(months[0].from, months[5].to), censusRows(months[0].from, months[5].to)]).then(([att, cen]) => {
    if (myRoute !== ROUTE_N) return;
    const rows = months.map(m => { const S = summarize(att, cen, m.from, m.to, isoD(today0())); return Object.assign({ S }, m); });
    body.innerHTML = '';
    body.append(columnChart(rows.map((m, i) => ({ a: m.S.attended, c: m.S.census, top: fmtN(m.S.attended), x1: m.short + (m.current ? ' (so far)' : ''), x2: m.S.people + ' ' + pl(m.S.people, 'person', 'people') })), { wide: true, label: 'Attended and census days by month' }));
    const prev = rows[4].S.attended, cur = rows[5].S.attended;
    body.append($$('div', { class: 'mt' }), table(rows.slice().reverse(), [
      { h: 'Month', v: m => m.from, render: m => m.name + ' ' + m.year + (m.current ? ' (so far)' : ''), w: '26%' },
      { h: 'Attended days', v: m => m.S.attended, r: true }, { h: 'People', v: m => m.S.people, r: true }, { h: 'Census days', v: m => m.S.census, r: true },
      { h: 'Showed up', v: m => m.S.rate || 0, r: true, render: m => m.S.rate == null ? '—' : pct(m.S.rateAtt, m.S.rateBase) },
      { h: 'Charged', v: m => m.S.charged, r: true }, { h: 'Weekdays not marked', v: m => m.S.unmarked.length, r: true, render: m => m.S.unmarked.length ? $$('span', { cls: 'warn', title: m.S.unmarked.join(', '), text: String(m.S.unmarked.length) }) : '0' }], { noSort: true }));
    body.append($$('p', { cls: 'note', text: 'Last full month: ' + fmtN(prev) + ' attended days. This month so far: ' + fmtN(cur) + '. "Showed up" counts only weekdays that have marks, so a closed day doesn’t pull it down.' }));
  }).catch(e => { if (myRoute === ROUTE_N) { body.innerHTML = ''; body.append($$('div', { cls: 'banner', text: e.signedOut ? (WEB ? 'Your Microsoft sign-in ended. Reload the page to sign in again, then press Refresh.' : 'LightningStep signed you out. Sign in, then click Refresh.') : 'The 6-month trend didn’t load: ' + e.message })); } });
  return card;
}
RENDER.attendance = async box => {
  const P = periodRange(APP.period);
  const [D, now, adm, dc] = await Promise.all([periodData(P), censusNow(), admissions(P.from, P.to), discharges(P.from, P.to)]);
  const S = D.S; const inP = r => r.date >= P.from && r.date <= P.to; const MK = { K: null };
  box.append($$('h1', { text: 'Attendance' }), $$('p', { cls: 'sub', text: 'PHP and IOP at CrossHope · ' + P.label + ': ' + P.line }));
  box.append($$('div', { cls: 'info' }, $$('b', { text: 'Attended days' }), ' are days someone was marked present: days delivered, the number to use for sessions and revenue. ', $$('b', { text: 'Census days' }), ' are days someone was admitted, weekends included.'));
  box.append($$('div', { cls: 'tiles' },
    tile('Attended days', fmtN(S.attended), 'Marked present', true, [cmpSlot('att'), mkSlot('att')]),
    tile('People', fmtN(S.people), S.byProgram.map(r => r.key + ' ' + r.ppl).join(' · ') || 'Nobody marked yet', false, [cmpSlot('ppl'), mkSlot('ppl')]),
    tile('Showed up', S.rate == null ? '—' : pct(S.rateAtt, S.rateBase), S.rate == null ? (S.attended ? 'Counted once today is over' : 'Nothing marked yet') : fmtN(S.rateAtt) + ' of ' + fmtN(S.rateBase) + ' weekday census days, finished days only', false, [cmpSlot('rate'), lsOnly()]),
    tile('Weekdays not marked', String(S.unmarked.length), (S.unmarked.length ? S.unmarked.map(d => shortDate(fromIso(d))).join(', ') : (S.todayOpen ? 'Only today, not done yet' : 'Every open weekday has marks')) + (S.closed.length ? ' · Closed: ' + closedLine(S.closed) : ''), false, [cmpSlot('unm'), lsOnly()])));
  const dayList = () => { const L = D.att.filter(inP).slice().sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.name.localeCompare(b.name));
    const st = new Map(MK.K ? MK.K.days.map(d => [d.key + '|' + d.date, d]) : []); // 0.6.0: Malky's sheet column when it has loaded
    const rows = [['Date', 'Name', 'MRN', 'Program', 'Payer', 'Charged'].concat(MK.K ? ['Malky’s sheet'] : [])].concat(L.map(r => [usDate(fromIso(r.date)), r.name, r.mrn, r.program, payerLabel(r.payor), r.charged ? 'Yes' : 'No'].concat(MK.K ? [mkDayWord(st.get(nameKey(r.name) + '|' + r.date) || {})] : [])));
    download('CrossHope attended days ' + P.from + ' to ' + P.to + '.xlsx', xlsxBytes('Attended days', rows, 'CrossHope attended days, PHP and IOP, ' + P.line), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'); };
  box.append($$('section', { cls: 'card mt' }, $$('div', { cls: 'hrow' }, $$('h2', { text: 'By program, ' + P.label.toLowerCase() }), $$('div', { style: 'display:flex;gap:8px;flex-wrap:wrap' }, $$('button', { cls: 'btn small', type: 'button', title: 'This file has patient names and MRNs. Keep it inside CrossHope.', onclick: dayList }, 'Day list with names (Excel)'), lsLink('Open the report in LightningStep', '/custom_report/view/' + ATTENDED_REPORT))),
    table(S.byProgram, [{ h: 'Program', v: r => r.label, w: '24%' }, { h: 'Attended days', v: r => r.att, r: true }, { h: 'People', v: r => r.ppl, r: true }, { h: 'Census days', v: r => r.cen, r: true }, { h: 'Showed up', v: r => r.rate || 0, r: true, render: r => r.rate == null ? '—' : Math.round(100 * r.rate) + '%' }, { h: 'Charged', v: r => r.chg, r: true }, { h: 'No charge yet', v: r => r.gap, r: true }],
      { foot: ['Total', S.attended, S.people, S.census, S.rate == null ? '—' : pct(S.rateAtt, S.rateBase), S.charged, S.noCharge], empty: 'No PHP or IOP days in this period yet.' }),
    S.noCharge ? $$('p', { cls: 'note', text: fmtN(S.noCharge) + ' attended ' + pl(S.noCharge, 'day has', 'days have') + ' no charge yet (' + S.byProgram.filter(r => r.gap).map(r => r.key + ' ' + r.gap).join(', ') + ').' }) : null));
  const mkHold = WEB ? $$('div') : null; if (mkHold) box.append(mkHold); // 0.6.0: Checked against Malky's sheet
  box.append(trendCard());
  box.append($$('div', { cls: 'grid2e' }, censusCard(now), payerMixCard(now)));
  // admits and discharges in the period
  const progCount = L => { const m = {}; L.forEach(r => { const k = /gaba|springs/i.test(r.program) ? 'Gaba/Springs' : r.program; m[k] = (m[k] || 0) + 1; }); return Object.entries(m).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + v).join(' · '); };
  box.append($$('section', { cls: 'card mt' }, $$('h2', { text: 'Admitted and discharged, ' + P.label.toLowerCase(), style: 'margin-bottom:6px' }),
    $$('p', { cls: 'note', style: 'margin:0 0 12px', text: adm.length + ' admitted (' + (progCount(adm) || 'none') + ') · ' + dc.length + ' discharged (' + (progCount(dc) || 'none') + ')' }),
    $$('div', { cls: 'grid2e', style: 'margin-top:0' },
      $$('div', {}, $$('div', { style: 'font-weight:600;margin-bottom:6px', text: 'Admitted (' + adm.length + ')' }), table(adm, [{ h: 'Date', v: r => r.date, nw: true, render: r => shortDate(fromIso(r.date)) }, { h: 'Name', v: r => r.name, render: r => r.client ? $$('a', { href: lsHref('/client/index/' + r.client), target: '_blank', rel: 'noopener', text: r.name }) : r.name }, { h: 'Program', v: r => r.program }, { h: 'Referral', v: r => r.referral }], { sortI: 0, dir: -1, maxH: '380px', empty: 'Nobody admitted in this period.' })),
      $$('div', {}, $$('div', { style: 'font-weight:600;margin-bottom:6px', text: 'Discharged (' + dc.length + ')' }), table(dc, [{ h: 'Date', v: r => r.date, nw: true, render: r => shortDate(fromIso(r.date)) }, { h: 'Name', v: r => r.name, render: r => r.client ? $$('a', { href: lsHref('/client/index/' + r.client), target: '_blank', rel: 'noopener', text: r.name }) : r.name }, { h: 'Program', v: r => r.program }, { h: 'Type', v: r => r.type.replace(/^Discharge /, '') }], { sortI: 0, dir: -1, maxH: '380px', empty: 'Nobody discharged in this period.' })))));
  // people in the period
  const people = buildReport(D.att, D.cen, { from: P.from, to: P.to, by: 'person', todayIso: isoD(today0()) }).rows;
  const peopleTable = K => table(people, [{ h: 'Name', v: r => r.label, w: '34%' }, { h: 'Attended days', v: r => r.att, r: true }, { h: 'Census days', v: r => r.cen, r: true }, { h: 'Showed up', v: r => r.rate || 0, r: true, render: r => r.rate == null ? '—' : Math.round(100 * r.rate) + '%' }, { h: 'No charge yet', v: r => r.gap, r: true }]
    .concat(K ? [{ h: 'Malky’s sheet', v: r => { const p = K.byPerson.get(nameKey(r.label)); return p && p.checked ? p.verified / p.checked : -1; }, r: true, render: r => mkPersonCell(K, r.label) }] : []), { maxH: '480px' });
  let peopleBox = peopleTable(null);
  box.append($$('details', { cls: 'card mt more' }, $$('summary', { text: 'Everyone in PHP or IOP, ' + P.label.toLowerCase() + ' (' + people.length + ')' }), $$('div', { class: 'mt' }), peopleBox));
  box.append(foot('From LightningStep, CrossHope (location 21). Attended days: report 14. Census days: census by date range. Census today and payer mix: the Home page census (primary payer on each row). Admissions and discharges: the admissions dashboard. Test patients are left out.' + (WEB ? ' Green double checks: the same days on Malky’s master billing sheet, read only.' : '')));
  attCompare(box, P); // 0.4.0
  fillMalky(box, P, D, (K, M) => { // 0.6.0
    MK.K = K; if (mkHold) mkHold.replaceWith(malkyCard(K, M, P));
    if (K) { const nb = peopleTable(K); peopleBox.replaceWith(nb); peopleBox = nb; }
  });
};
