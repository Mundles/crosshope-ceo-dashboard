
// ---------- Money and follow-through ----------
// Billing lists are LightningStep's own dashboard lists. Amounts are billed amounts, not what payers will pay.
const STAGES = [
  { id: 'cq', label: 'Approved, no claim yet', means: 'Charges approved but not put on a claim', amt: r => numOf(r.formattedtotal || r.total), dos: r => r.servicedate, color: 'var(--st-cq,#1D4ED8)', link: '/financialdashboard/chargesdashboard' },
  { id: 'inp', label: 'Sent, waiting on the payer', means: 'Claims at the payer, not paid yet (open balance)', amt: r => numOf(r.rawbalance), dos: r => r.formattedstartdate, color: '#60A5FA', link: '/claimsdashboard' },
  { id: 'dra', label: 'Drafts, not sent', means: 'Claims built but not sent yet', amt: r => numOf(r.rawamount) || numOf(r.claimamount), dos: r => r.formattedstartdate, color: '#F59E0B', link: '/claimsdashboard' },
  { id: 'rej', label: 'Rejected', means: 'Claims the payer turned back; they need a fix', amt: r => numOf(r.rawamount) || numOf(r.claimamount), dos: r => r.formattedstartdate, color: '#EA580C', link: '/claimsdashboard' },
  { id: 'den', label: 'Denied', means: 'The payer said no: appeal, correct or write off', amt: r => numOf(r.rawamount) || numOf(r.claimamount), dos: r => r.formattedstartdate, color: 'var(--st-den,#B91C1C)', link: '/claimsdashboard' },
  { id: 'era', label: 'Payments not applied', means: 'Money received, not matched to claims yet (all locations)', amt: r => numOf(r.unappliedamount), dos: r => r.checkdate, color: 'var(--st-era,#6B7280)', link: '/financialdashboard/paymentsdashboard' }
];
const BUCKETS = [[0, 30, '0 to 30 days'], [31, 60, '31 to 60'], [61, 90, '61 to 90'], [91, 180, '91 to 180'], [181, 1e9, 'Over 180']];
RENDER.money = async box => {
  const t0 = today0(), todayIso = isoD(t0); const M = periodRange('month');
  const [feeds, chg, now, day, att] = await Promise.all([
    Promise.all(STAGES.map(s => moneyFeed(s.id))), moneyFeed('chg'), censusNow(), isWeekday(t0) ? attendanceDay(todayIso) : Promise.resolve(null), attendedRows(M.from, M.to)]);
  const rows = STAGES.map((s, i) => { const L = feeds[i]; const ages = L.map(r => { const d = parseDate(s.dos(r)); return d ? dayDiff(t0, d) : null; }); return { s, n: L.length, amt: L.reduce((a, r) => a + s.amt(r), 0), oldest: Math.max(-1, ...ages.filter(a => a != null)), b: BUCKETS.map(([lo, hi]) => L.reduce((a, r, j) => a + (ages[j] != null && ages[j] >= lo && ages[j] <= hi ? s.amt(r) : 0), 0)) }; });
  const total = rows.reduce((a, x) => a + x.amt, 0); const R = id => rows.find(x => x.s.id === id);
  box.append($$('h1', {}, 'Money and follow-through', lsOnlyChip()), $$('p', { cls: 'sub', text: 'CrossHope clinic, all payers. Billed amounts, not what payers will pay.' }));
  box.append($$('div', { cls: 'tiles' },
    tile('Waiting to be paid', money0(total), 'Everything billed or ready to bill', true),
    tile('Ready to bill, no claim yet', money0(R('cq').amt), R('cq').n + ' approved ' + pl(R('cq').n, 'charge', 'charges')),
    tile('Sent, waiting on payers', money0(R('inp').amt), R('inp').n + ' ' + pl(R('inp').n, 'claim', 'claims')),
    tile('Rejected or denied', money0(R('rej').amt + R('den').amt), (R('rej').n + R('den').n) + ' ' + pl(R('rej').n + R('den').n, 'claim needs', 'claims need') + ' work')));
  const strip = $$('div', { style: 'display:flex;height:22px;border-radius:8px;overflow:hidden;margin:4px 0 14px', 'aria-hidden': 'true' }, rows.map(x => $$('span', { style: 'width:' + (total ? 100 * x.amt / total : 0) + '%;background:' + x.s.color })));
  box.append($$('section', { cls: 'card mt' }, $$('h2', { text: 'Where the money is', style: 'margin-bottom:8px' }), strip,
    // 0.5.0: what each stage means sits under its name (a separate column made every row tall on a phone)
    table(rows, [{ h: 'Stage', v: x => x.s.label, w: '44%', render: x => $$('div', {}, $$('div', { style: 'font-weight:600' }, $$('i', { style: 'display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:8px;background:' + x.s.color }), x.s.label),
        $$('div', { style: 'color:var(--text2);font-weight:400;font-size:12.5px;margin-top:2px' }, x.s.means, ' · ', $$('a', { href: lsHref(x.s.link), target: '_blank', rel: 'noopener', text: 'Open in LightningStep' }))) },
      { h: 'Amount', v: x => x.amt, r: true, render: x => money0(x.amt) }, { h: 'Share', v: x => x.amt, r: true, render: x => pct(x.amt, total) }, { h: 'Items', v: x => x.n, r: true },
      { h: 'Oldest', v: x => x.oldest, r: true, render: x => x.oldest >= 0 ? x.oldest + ' days' : '—' }],
      { foot: ['Total', money0(total), total ? '100%' : '', rows.reduce((a, x) => a + x.n, 0), ''], noSort: true })));
  box.append($$('section', { cls: 'card mt' }, $$('h2', { text: 'How old it is', style: 'margin-bottom:4px' }), $$('p', { cls: 'note', style: 'margin:0 0 12px', text: 'Days since the date of service (check date for payments).' }),
    table(rows, [{ h: 'Stage', v: x => x.s.label, w: '26%' }].concat(BUCKETS.map((b, i) => ({ h: b[2], v: x => x.b[i], r: true, render: x => x.b[i] ? money0(x.b[i]) : '·' })), [{ h: 'Total', v: x => x.amt, r: true, render: x => money0(x.amt) }]),
      { foot: ['All stages'].concat(BUCKETS.map((b, i) => money0(rows.reduce((a, x) => a + x.b[i], 0))), [money0(total)]), noSort: true })));
  // follow-through boxes: click one to see its list
  const F = followThrough(now, day, summarize(att, [], M.from, M.to, todayIso));
  const noChargeRows = att.filter(r => !r.charged).sort((a, b) => a.date < b.date ? -1 : 1);
  const dayB = day ? checkInBoard(day.enrolled, day.attended) : null; const openToday = dayB ? ['PHP', 'IOP'].flatMap(p => dayB[p].open.map(n => ({ name: n, program: p }))) : [];
  const holT = holidayName(todayIso); const closedToday = !!holT && !!dayB && !(dayB.PHP.marked.length + dayB.IOP.marked.length);
  const BOX = {
    today: { kind: closedToday ? 'info' : new Date().getHours() >= 14 ? 'need' : 'watch', word: closedToday ? 'Closed' : 'Today', n: closedToday ? 0 : openToday.length, d: closedToday ? 'Clinic closed today: ' + holT : 'PHP and IOP not marked today yet', list: () => table(openToday, [{ h: 'Name', v: r => r.name }, { h: 'Program', v: r => r.program }], { empty: 'Everyone on today’s list is marked.' }), more: $$('a', { cls: 'btn small', href: hashFor('today') }, 'Open Today’s check-in') },
    noCharge: { kind: 'watch', word: 'Watch', n: noChargeRows.length, d: 'Attended days this month with no charge yet', list: () => table(noChargeRows, [{ h: 'Date', v: r => r.date, nw: true, render: r => shortDate(fromIso(r.date)) }, { h: 'Name', v: r => r.name }, { h: 'Program', v: r => r.program }, { h: 'Payer', v: r => payerLabel(r.payor) }], { maxH: '420px' }), more: lsLink('Charges Dashboard', '/financialdashboard/chargesdashboard') },
    authEnd: { kind: 'need', word: 'Needs action', n: F.authEnd.length, d: 'PHP or IOP authorizations ended or ending within 7 days', list: () => table(F.authEnd, [{ h: 'Name', v: r => r.name, render: r => $$('a', { href: lsHref('/client/index/' + r.client), target: '_blank', rel: 'noopener', text: r.name }) }, { h: 'Program', v: r => r.program }, { h: 'Payer', v: r => payerLabel(r.payor) }, { h: 'Auth through', v: r => r.authTo, nw: true, render: r => shortDate(fromIso(r.authTo)) }, { h: 'Days left', v: r => r.left, r: true, render: r => r.left < 0 ? 'ended ' + (-r.left) + ' d ago' : String(r.left) }], { empty: 'None ending in the next 7 days.' }), more: lsLink('Auth status dashboard', '/authstatusdashboard') },
    authNone: { kind: 'watch', word: 'Watch', n: F.authNone.length, d: 'PHP or IOP with no authorization date on file', list: () => table(F.authNone, [{ h: 'Name', v: r => r.name, render: r => $$('a', { href: lsHref('/client/index/' + r.client), target: '_blank', rel: 'noopener', text: r.name }) }, { h: 'Program', v: r => r.program }, { h: 'Payer', v: r => payerLabel(r.payor) }, { h: 'Started', v: r => r.started, render: r => r.started ? shortDate(fromIso(r.started)) : '' }]), more: $$('p', { cls: 'note', text: 'Original Medicare, private pay, scholarship and grant patients are left out. Some payers may not need an authorization, so this is a list to check, not a list of errors.' }) },
    noPayer: { kind: 'watch', word: 'Watch', n: F.noPayer.length, d: 'On today’s clinic census with no payer set', list: () => table(F.noPayer, [{ h: 'Name', v: r => r.name, render: r => $$('a', { href: lsHref('/client/index/' + r.client), target: '_blank', rel: 'noopener', text: r.name }) }, { h: 'Program', v: r => r.program }, { h: 'Started', v: r => r.started, render: r => r.started ? shortDate(fromIso(r.started)) : '' }]), more: $$('p', { cls: 'note', text: 'Charges for a patient with no payer don’t reach the billing queues.' }) },
    chg: { kind: 'info', word: 'Billing', n: chg.length, d: 'Charges waiting for approval', list: () => { const m = {}; chg.forEach(r => { const k = stripTags(r.servicename) || '(no service)'; m[k] = (m[k] || 0) + 1; }); return table(Object.entries(m).map(([k, v]) => ({ k, v })).sort((a, b) => b.v - a.v), [{ h: 'Service', v: r => r.k }, { h: 'Charges', v: r => r.v, r: true }]); }, more: lsLink('Charges Dashboard', '/financialdashboard/chargesdashboard') }
  };
  if (!day) delete BOX.today;
  const show = APP.params.get('show'); const detail = $$('div', { class: 'mt' });
  const boxes = $$('div', { cls: 'boxes' });
  const paint = id => { boxes.querySelectorAll('.box').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.id === id))); detail.innerHTML = ''; const b = BOX[id]; if (!b) return; detail.append($$('div', { cls: 'hrow' }, $$('h2', { text: b.d + ' (' + b.n + ')' }), b.more || null), b.list()); };
  Object.entries(BOX).forEach(([id, b]) => boxes.append($$('button', { cls: 'box', type: 'button', 'data-id': id, 'aria-pressed': 'false', onclick: () => paint(id) }, status(b.n ? b.kind : 'ok', b.n ? b.word : 'Clear'), $$('div', { cls: 'n', text: fmtN(b.n) }), $$('div', { cls: 'd', text: b.d }))));
  box.append($$('section', { cls: 'card mt' }, $$('h2', { text: 'Follow-through', style: 'margin-bottom:4px' }), $$('p', { cls: 'note', style: 'margin:0 0 12px', text: 'Tap a box to see who it is.' }), boxes, detail));
  if (show && BOX[show]) paint(show);
  box.append(foot('From LightningStep’s Charges, Claims and Payments dashboards, the census and the Attendance page, CrossHope (location 21). Payments have no location in LightningStep, so they cover every location.'));
};
