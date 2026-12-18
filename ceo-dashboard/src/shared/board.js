
// ---------- board summary: one month against the month before (Abigail, through Mendy, 17 Dec 2026) ----------
// One page for the board, to print, save as PDF or paste in an email. Counts only, no patient names.
// Each row: [label, this, before, kind, good]. kind: n (a count), dec (one decimal), days, pct (a share or rate).
// good: 'up' or 'down' when one way is better, null when neither is (stays, discharges, payer shares).
// noArrow: shown for this period only (e.g. "not charged yet": older months have had longer to be charged).
function boardFigures(D) {
  const P = D.cur, B = D.prev, t = D.todayIso;
  const cs = w => censusStats(D.cen, { from: w.from, to: w.to, programs: CLINIC_PROGRAMS, by: 'program', todayIso: t });
  const ct = w => censusStats(D.cen, { from: w.from, to: w.to, programs: CLINIC_PROGRAMS, by: 'ptype', todayIso: t });
  const st = w => stayStats(D.dcs, { from: w.from, to: w.to, programs: CLINIC_PROGRAMS });
  const ad = w => D.adm.filter(r => r.date >= w.from && r.date <= w.to && clinicProgram(r.program));
  const at = w => summarize(D.att, D.cenPI, w.from, w.to, t);
  const [C1, C0, Y1, Y0, S1, S0, A1, A0, T1, T0] = [cs(P), cs(B), ct(P), ct(B), st(P), st(B), ad(P), ad(B), at(P), at(B)];
  const progs = CLINIC_PROGRAMS.filter(p => C1.byProgram[p].days || C0.byProgram[p].days);
  const census = [['Average daily census', C1.adc, C0.adc, 'dec', 'up']]
    .concat(progs.map(p => ['    ' + p, C1.byProgram[p].adc, C0.byProgram[p].adc, 'dec', 'up']))
    .concat([['People served', C1.people, C0.people, 'n', 'up'], ['New admissions', A1.length, A0.length, 'n', 'up'], ['Discharges', S1.discharges, S0.discharges, 'n', null]]);
  const stayRow = (label, L) => { const a = stayAvgFor(S1, L), b = stayAvgFor(S0, L); return a.avg == null && b.avg == null ? null : [label, a.avg, b.avg, 'days', null]; };
  const stays = [stayRow('Average stay, PHP and IOP', ['PHP', 'IOP']), stayRow('Average stay, OP', ['OP']), stayRow('Average stay, OBOT/OP and OBOT', ['OBOT/OP', 'OBOT'])].filter(Boolean);
  const attendance = [
    ['Attended days', T1.attended, T0.attended, 'n', 'up'], ['People who attended', T1.people, T0.people, 'n', 'up'],
    ['Showed up (attended of weekday census days)', T1.rate, T0.rate, 'pct', 'up'], ['Weekdays nobody marked', T1.unmarked.length, T0.unmarked.length, 'n', 'down'],
    ['Attended days charged so far', T1.charged, T0.charged, 'n', null, true]];
  const types = {}; Y1.rows.concat(Y0.rows).forEach(r => { types[r.key] = 1; });
  const share = (Y, k) => { const r = Y.rows.find(x => x.key === k); return r ? r.share : 0; };
  const payers = Object.keys(types).sort((a, b) => share(Y1, b) - share(Y1, a) || a.localeCompare(b)).map(k => [k, share(Y1, k), share(Y0, k), 'pct', null]);
  const left = {}; Object.keys(S1.types).concat(Object.keys(S0.types)).forEach(k => { left[k] = 1; });
  const howLeft = Object.keys(left).sort((a, b) => (S1.types[b] || 0) - (S1.types[a] || 0) || a.localeCompare(b)).map(k => [k, S1.types[k] || 0, S0.types[k] || 0, 'n', null]);
  return [
    { title: 'Census, all clinic programs', rows: census.concat(stays) },
    { title: 'Group attendance, PHP and IOP', rows: attendance },
    { title: 'Census days by payer type (share)', rows: payers },
    { title: 'How people left (discharges by type)', rows: howLeft }
  ].filter(s => s.rows.length);
}
// One value, the way the board page shows it
function boardVal(v, kind) { if (v == null || (typeof v === 'number' && !isFinite(v))) return '—'; return kind === 'pct' ? Math.round(100 * v) + '%' : kind === 'dec' ? dec1(v) : kind === 'days' ? days1(v) : fmtN(v); }
// The change column: "+9 (8%)", "−4 points", "+0.8 days", "No change"
function boardChange(a, b, kind) {
  if (a == null || b == null || !isFinite(a) || !isFinite(b)) return '—';
  const sign = d => d > 0 ? '+' : '−';
  if (kind === 'pct') { const d = Math.round(a * 100) - Math.round(b * 100); return d ? sign(d) + Math.abs(d) + (Math.abs(d) === 1 ? ' point' : ' points') : 'No change'; }
  if (kind === 'dec' || kind === 'days') { const d = Math.round(a * 10) - Math.round(b * 10); return d ? sign(d) + (Math.abs(d) / 10).toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + (kind === 'days' ? ' days' : '') : 'No change'; }
  const d = Math.round(a) - Math.round(b); return d ? sign(d) + fmtN(Math.abs(d)) + (b >= 10 ? ' (' + Math.round(100 * Math.abs(d) / b) + '%)' : '') : 'No change';
}
function boardDir(a, b, kind, good) {
  if (a == null || b == null || !isFinite(a) || !isFinite(b) || !good) return '';
  const d = kind === 'pct' ? Math.round(a * 100) - Math.round(b * 100) : kind === 'n' ? Math.round(a) - Math.round(b) : Math.round(a * 10) - Math.round(b * 10);
  return !d ? '' : (d > 0) === (good === 'up') ? 'good' : 'bad';
}
// Plain text for an email or Teams (no names)
function boardText(title, curName, prevName, sections) {
  const lines = [title, ''];
  sections.forEach(s => {
    lines.push(s.title);
    s.rows.forEach(r => { const [label, a, b, kind, , noArrow] = r; lines.push('- ' + label.trim() + ': ' + boardVal(a, kind) + (noArrow ? '' : ' (' + prevName + ' ' + boardVal(b, kind) + ', ' + boardChange(a, b, kind).replace(/^No change$/, 'no change') + ')')); });
    lines.push('');
  });
  lines.push('Source: LightningStep, CrossHope clinic (PHP, IOP, OP, OBOT/OP, OBOT). Gaba/Springs nursing homes and test patients left out. No patient names.');
  return lines.join('\n');
}
