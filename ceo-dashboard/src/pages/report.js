
// ---------- Build a report ----------
const QUICK = [['yesterday', 'Yesterday'], ['week', 'This week'], ['month', 'This month'], ['last', 'Last month'], ['last3', 'Last 3 months'], ['ytd', 'Year to date']];
function quickRange(k) {
  if (PERIOD_KEYS.includes(k)) { const P = periodRange(k); return { from: P.from, to: P.to }; }
  const t = today0();
  if (k === 'last3') return { from: isoD(new Date(t.getFullYear(), t.getMonth() - 2, 1)), to: isoD(t) };
  if (k === 'ytd') return { from: isoD(new Date(t.getFullYear(), 0, 1)), to: isoD(t) };
  return null;
}
const SPLITS = [['payer', 'Payer'], ['program', 'Program'], ['week', 'Week'], ['month', 'Month'], ['day', 'Day'], ['person', 'Person']];
function reportTitle(o) { return 'CrossHope ' + (o.programs.length === 2 ? 'PHP and IOP' : o.programs.join(' and ')) + ', ' + shortDate(fromIso(o.from)) + (o.from === o.to ? '' : ' to ' + shortDate(fromIso(o.to))) + (fromIso(o.to).getFullYear() !== new Date().getFullYear() || fromIso(o.from).getFullYear() !== fromIso(o.to).getFullYear() ? ', ' + fromIso(o.to).getFullYear() : '') + ', by ' + SPLITS.find(s => s[0] === o.by)[1].toLowerCase(); }
RENDER.report = async box => {
  const savedId = APP.params.get('saved'); const saved = savedId ? savedReports().find(s => s.id === savedId) : null;
  const st = Object.assign({ quick: 'month', programs: ['PHP', 'IOP'], by: 'payer' }, saved || {});
  if (st.quick) Object.assign(st, quickRange(st.quick));
  box.append($$('h1', { text: saved ? saved.name : 'Build a report' }), $$('p', { cls: 'sub', text: 'Pick the dates and how to split it. The numbers come straight from LightningStep' + (WEB ? '.' : ' on your sign-in.') }));
  const fromI = $$('input', { type: 'date', value: st.from, max: isoD(today0()) }), toI = $$('input', { type: 'date', value: st.to, max: isoD(today0()) });
  const quick = $$('div', { cls: 'pills' }); const paintQuick = () => quick.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.k === st.quick)));
  QUICK.forEach(([k, l]) => quick.append($$('button', { type: 'button', 'data-k': k, text: l, onclick: () => { st.quick = k; const r = quickRange(k); fromI.value = r.from; toI.value = r.to; paintQuick(); run(); } })));
  [fromI, toI].forEach(i => i.addEventListener('change', () => { st.quick = null; paintQuick(); }));
  const progBoxes = ['PHP', 'IOP'].map(p => { const c = $$('input', { type: 'checkbox' }); c.checked = st.programs.includes(p); return [p, c]; });
  const splits = $$('div', { cls: 'pills splits', role: 'group', 'aria-label': 'Split by' }); const paintSplit = () => splits.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.k === st.by)));
  SPLITS.forEach(([k, l]) => splits.append($$('button', { type: 'button', 'data-k': k, text: l, onclick: () => { st.by = k; paintSplit(); run(); } })));
  const runBtn = $$('button', { cls: 'btn main', type: 'button', style: 'margin-top:auto', text: 'Show the report', onclick: () => run() });
  box.append($$('section', { cls: 'card' }, $$('div', { cls: 'form' },
    $$('div', { cls: 'grp' }, $$('span', { cls: 'h', text: '1. Dates' }), $$('div', { style: 'display:flex;gap:8px;flex-wrap:wrap' }, $$('label', { cls: 'f' }, 'From', fromI), $$('label', { cls: 'f' }, 'To', toI)), quick),
    $$('div', { cls: 'grp' }, $$('span', { cls: 'h', text: '2. Programs' }), progBoxes.map(([p, c]) => $$('label', { cls: 'c' }, c, p)), $$('p', { cls: 'note', style: 'margin:0', text: 'Attendance is marked for PHP and IOP only.' })),
    $$('div', { cls: 'grp' }, $$('span', { cls: 'h', text: '3. Split it by' }), splits, runBtn))));
  paintQuick(); paintSplit();
  const out = $$('section', { cls: 'card mt' }); box.append(out);
  let last = null;
  async function run() {
    const o = { from: fromI.value, to: toI.value, programs: progBoxes.filter(([p, c]) => c.checked).map(([p]) => p), by: st.by, quick: st.quick };
    out.innerHTML = '';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(o.from) || !/^\d{4}-\d{2}-\d{2}$/.test(o.to) || o.from > o.to) { out.append($$('div', { cls: 'banner', text: 'Pick a From date on or before the To date.' })); return; }
    if (!o.programs.length) { out.append($$('div', { cls: 'banner', text: 'Tick PHP, IOP or both.' })); return; }
    if (dayDiff(fromIso(o.to), fromIso(o.from)) > 400) { out.append($$('div', { cls: 'banner', text: 'Pick 13 months or less at a time.' })); return; }
    out.append(loadingBox()); runBtn.disabled = true;
    try {
      const [att, cen] = await Promise.all([attendedRows(o.from, o.to), censusRows(o.from, o.to)]);
      const R = buildReport(att, cen, Object.assign({ todayIso: isoD(today0()) }, o)); last = { o, R }; out.innerHTML = '';
      const head = SPLITS.find(s => s[0] === o.by)[1];
      const cols = [{ h: head, v: r => o.by === 'payer' || o.by === 'program' || o.by === 'person' ? r.label : r.key, render: r => r.label, w: '30%' }, { h: 'Attended days', v: r => r.att, r: true }, { h: 'People', v: r => r.ppl, r: true }, { h: 'Census days', v: r => r.cen, r: true }, { h: 'Showed up', v: r => r.rate || 0, r: true, render: r => r.rate == null ? '—' : Math.round(100 * r.rate) + '%' }, { h: 'Charged', v: r => r.chg, r: true }, { h: 'No charge yet', v: r => r.gap, r: true }];
      const T = R.total; const totRate = T.rate == null ? '—' : Math.round(100 * T.rate) + '%';
      const asRows = () => [[head, 'Attended days', 'People', 'Census days', 'Showed up', 'Charged', 'No charge yet']].concat(R.rows.map(r => [r.label, r.att, r.ppl, r.cen, r.rate == null ? '' : { pct: Math.round(100 * r.rate) / 100 }, r.chg, r.gap]), [['Total', T.att, T.ppl, T.cen, T.rate == null ? '' : { pct: Math.round(100 * T.rate) / 100 }, T.chg, T.gap]]);
      const title = reportTitle(o); const fname = 'CrossHope report by ' + head.toLowerCase() + ' ' + o.from + ' to ' + o.to;
      const name = $$('input', { type: 'text', placeholder: 'Name, e.g. Monthly by payer', style: 'font-size:14px;padding:6px 8px;border:1px solid var(--line2);border-radius:8px;min-height:36px', 'aria-label': 'Report name' });
      const saveRow = $$('div', { style: 'display:none;gap:8px;align-items:center;flex-wrap:wrap;margin-top:10px' }, name, $$('button', { cls: 'btn small main', type: 'button', text: 'Save', onclick: () => {
        const n = name.value.trim(); if (n.length < 2) { toast('Type a name first.'); return; }
        const L = savedReports().filter(s => s.name !== n); const rec = { id: 'r' + Date.now().toString(36), name: n, programs: o.programs, by: o.by }; if (o.quick) rec.quick = o.quick; else { rec.from = o.from; rec.to = o.to; }
        L.unshift(rec); setSavedReports(L); paintNav(); saveRow.style.display = 'none'; toast('Saved. It’s on the left under "Your saved reports". ' + (o.quick ? 'It always uses ' + QUICK.find(q => q[0] === o.quick)[1].toLowerCase() + '.' : 'It keeps these exact dates.'), 4000); } }),
        $$('button', { cls: 'btn small', type: 'button', text: 'Cancel', onclick: () => { saveRow.style.display = 'none'; } }));
      const delBtn = saved ? $$('button', { cls: 'btn small', type: 'button', text: 'Remove this saved report', onclick: () => { setSavedReports(savedReports().filter(s => s.id !== saved.id)); go('report'); } }) : null;
      out.append($$('div', { cls: 'hrow' }, $$('h2', { text: title }), $$('div', { cls: 'noprint', style: 'display:flex;gap:8px;flex-wrap:wrap' },
        $$('button', { cls: 'btn small', type: 'button', text: 'Excel', onclick: () => download(fname + '.xlsx', xlsxBytes(head + ' report', asRows(), title), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet') }),
        $$('button', { cls: 'btn small', type: 'button', text: 'CSV', onclick: () => download(fname + '.csv', csvText(asRows().map(r => r.map(v => v && typeof v === 'object' ? Math.round(100 * v.pct) + '%' : v))), 'text/csv;charset=utf-8') }),
        $$('button', { cls: 'btn small', type: 'button', text: 'Copy', onclick: async () => toast(await copyText(title + '\n' + asRows().map(r => r.map(v => v && typeof v === 'object' ? Math.round(100 * v.pct) + '%' : v).join('\t')).join('\n')) ? 'Copied. Paste it into Excel, an email or Teams.' : 'Copy didn’t work.') }),
        $$('button', { cls: 'btn small', type: 'button', text: 'Print', onclick: () => window.print() }),
        $$('button', { cls: 'btn small soft', type: 'button', text: 'Save this report', onclick: () => { saveRow.style.display = 'flex'; name.focus(); } }), delBtn)), saveRow);
      out.append(table(R.rows, cols, { foot: ['Total', T.att, T.ppl, T.cen, totRate, T.chg, T.gap], empty: 'Nothing in these dates.', maxH: '560px' }));
      out.append($$('p', { cls: 'note', text: 'People are counted once in the total even when they show in more than one row. "Showed up" is attended days out of census days on weekdays that have marks.' + (o.by === 'person' ? ' This list has patient names: keep the file inside CrossHope.' : ' The files hold counts only, no patient names.') }));
    } catch (e) { out.innerHTML = ''; out.append($$('div', { cls: 'banner', text: e.signedOut ? (WEB ? 'Your Microsoft sign-in ended. Reload the page to sign in again, then press Show the report.' : 'LightningStep signed you out. Sign in, then click Show the report.') : 'The report didn’t load: ' + e.message })); }
    runBtn.disabled = false; stamp();
  }
  await run();
};
