
// ---------- Board summary: a month against the month before, one page to print or email (0.4.0) ----------
function boardMonths() { const out = []; const t = today0(); for (let d = new Date(t.getFullYear(), t.getMonth() - 1, 1); d >= new Date(2026, 0, 1) && out.length < 24; d = new Date(d.getFullYear(), d.getMonth() - 1, 1)) out.push(isoD(d).slice(0, 7)); return out; }
function boardWindows(m) {
  const todayIso = isoD(today0());
  if (m === 'now') {
    const fin = finishedPart(isoD(monthStart(today0())), todayIso, todayIso); if (!fin) return null;
    const R = priorRange('month', fin.from, fin.to);
    return { cur: { from: fin.from, to: fin.to }, prev: { from: R.from, to: R.to }, curName: spanLabel(fin.from, fin.to), prevName: R.label, title: MONTHS[today0().getMonth()] + ' so far (' + spanLabel(fin.from, fin.to) + ', finished days)' };
  }
  const s = fromIso(m + '-01'); const e = monthEnd(s); const R = priorRange('last', isoD(s), isoD(e));
  return { cur: { from: isoD(s), to: isoD(e) }, prev: { from: R.from, to: R.to }, curName: MONTHS[s.getMonth()], prevName: R.label, title: MONTHS[s.getMonth()] + ' ' + s.getFullYear() };
}
RENDER.board = async box => {
  const months = boardMonths(); const m0 = APP.params.get('m');
  const m = m0 === 'now' || months.includes(m0) ? m0 : (months[0] || 'now');
  const W = boardWindows(m) || boardWindows(months[0]);
  const todayIso = isoD(today0());
  const lo = W.prev.from, hiLoad = [isoD(monthEnd(fromIso(W.cur.to))), todayIso].sort()[0]; // whole months: the same pieces other pages load
  const [cen, att, cenPI, adm, dcs] = await Promise.all([clinicCensusRows(lo, hiLoad), attendedRows(lo, hiLoad), censusRows(lo, hiLoad), admissions(W.prev.from, W.cur.to), discharges(W.prev.from, W.cur.to)]);
  const sections = boardFigures({ cen, att, cenPI, adm, dcs, cur: W.cur, prev: W.prev, todayIso });
  const title = 'CrossHope summary: ' + W.title;
  const pick = $$('select', { 'aria-label': 'Which month', style: 'font-size:14px;padding:8px;border:1px solid var(--line2);border-radius:8px;min-height:40px', onchange: e => go('board', { m: e.target.value }) },
    $$('option', { value: 'now', text: MONTHS[today0().getMonth()] + ' so far', selected: m === 'now' ? true : null }),
    months.map(k => { const d = fromIso(k + '-01'); return $$('option', { value: k, text: MONTHS[d.getMonth()] + ' ' + d.getFullYear(), selected: k === m ? true : null }); }));
  const xRows = () => [['Measure', W.curName, W.prevName, 'Change']].concat(...sections.map(s => [[], [s.title]].concat(s.rows.map(r => [r[0].trim(), boardVal(r[1], r[3]), r[5] ? '' : boardVal(r[2], r[3]), r[5] ? '' : boardChange(r[1], r[2], r[3])]))));
  box.append($$('div', { cls: 'noprint', style: 'display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:16px' },
    $$('h1', { text: 'Board summary', style: 'margin-right:auto' }), pick,
    $$('button', { cls: 'btn main', type: 'button', onclick: () => window.print() }, 'Print or save as PDF'),
    $$('button', { cls: 'btn', type: 'button', onclick: async () => toast(await copyText(boardText(title + ' (compared with ' + W.prevName + ')', W.curName, W.prevName, sections)) ? 'Copied. Paste it into an email or Teams. It has no patient names.' : 'Copy didn’t work.') }, svgIcon(ICON.copy, 16), 'Copy for email'),
    $$('button', { cls: 'btn', type: 'button', onclick: () => download('CrossHope board summary ' + W.cur.from + ' to ' + W.cur.to + '.xlsx', xlsxBytes('Summary', xRows(), title + ', compared with ' + W.prevName), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet') }, 'Excel')));
  const sheet = $$('section', { cls: 'card board' },
    $$('div', { cls: 'bhead' }, LOGO(), $$('div', {}, $$('h2', { text: title }), $$('p', { cls: 'note', style: 'margin:2px 0 0', text: 'Compared with ' + W.prevName + '. Prepared ' + longDate(today0()) + ' from LightningStep.' }))));
  sections.forEach(s => {
    const t = $$('table', { cls: 't bt' },
      $$('thead', {}, $$('tr', {}, $$('th', { scope: 'col', text: s.title, style: 'width:46%' }), $$('th', { scope: 'col', cls: 'r', text: W.curName }), $$('th', { scope: 'col', cls: 'r', text: W.prevName }), $$('th', { scope: 'col', cls: 'r', text: 'Change' }))),
      $$('tbody', {}, s.rows.map(r => { const [label, a, b, kind, good, noArrow] = r; const dir = noArrow ? '' : boardDir(a, b, kind, good); const ind = /^\s/.test(label);
        return $$('tr', {}, $$('th', { scope: 'row', text: label.trim(), style: ind ? 'padding-left:26px;color:var(--text2)' : '' }), $$('td', { cls: 'r', text: boardVal(a, kind) }), $$('td', { cls: 'r', text: noArrow ? '' : boardVal(b, kind) }),
          $$('td', { cls: 'r chg ' + dir, text: noArrow ? 'As of today' : boardChange(a, b, kind) })); })));
    sheet.append($$('div', { cls: 'btwrap' }, t)); // 0.5.0: scrolls sideways on a narrow phone instead of spilling out
  });
  sheet.append($$('p', { cls: 'note', text: 'Clinic programs: PHP, IOP, OP, OBOT/OP and OBOT at CrossHope (location 21). Gaba/Springs nursing homes and test patients are left out. Average daily census is census days divided by calendar days. Showed up is attended days divided by census days on weekdays that have marks. Average stay is days from admission to discharge, for people discharged in the month (same-day stays left out). Green is better, orange is worse; payer shares, stays and discharges have no color. No patient names. New admissions leave out moves between programs (PHP to IOP and the like).' }));
  box.append(sheet);
  if (WEB) { // 0.6.0: one line on how the month's attended days agree with Malky's sheet
    const mkNote = $$('p', { cls: 'note', text: 'Checking the attended days against Malky’s sheet…' }); sheet.append(mkNote); const myRoute = ROUTE_N;
    malkyRows(isoD(monthStart(fromIso(W.cur.from))), [isoD(monthEnd(fromIso(W.cur.to))), todayIso].sort()[0]).then(M => {
      if (myRoute !== ROUTE_N) return;
      if (!M || M.problem) { mkNote.remove(); return; }
      const K = malkyCheck(att, cenPI, M, W.cur.from, W.cur.to); const checked = K.n.attended - K.n.later;
      mkNote.textContent = checked ? 'Checked against Malky’s master billing sheet: ' + fmtN(K.n.verified) + ' of ' + fmtN(checked) + ' attended days verified (her sheet is entered through ' + shortDate(fromIso(K.through)) + ')' + (K.n.missing ? '; ' + fmtN(K.n.missing) + ' not on her sheet yet' : '') + (K.n.extra ? '; ' + fmtN(K.n.extra) + ' of her lines not marked attended in LightningStep' : '') + '.' : 'Malky’s sheet has no days entered for this month yet.';
    }).catch(() => mkNote.remove());
  }
  box.append(foot('From LightningStep: census by date range, the Attended Days report (14), and the admissions and discharges lists.' + (WEB ? ' The last line checks attended days against Malky’s master billing sheet, read only.' : '')));
};
