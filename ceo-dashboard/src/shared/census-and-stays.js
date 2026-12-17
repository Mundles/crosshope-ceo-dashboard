
// ---------- census and stays: every clinic program (no page needed; tests/census.test.js checks these) ----------
// Clinic programs at Cross Hope (location 21), LightningStep program ids checked 17 Dec 2026: PHP 219, IOP 20, OP 21,
// OBOT 1, OBOT/OP 83. Id 83 also holds the Gaba/Springs nursing homes ("OBOT/OP - Gaba/Springs"), told apart by name and
// left out here (Mendy, 17 Dec: all clinic programs). "IOP. 1" (230) and "PHP." (233) are LightningStep's auto-charge-off
// copies of IOP and PHP; they count with IOP and PHP.
const CLINIC_PROGRAMS = ['PHP', 'IOP', 'OP', 'OBOT/OP', 'OBOT'];
const CLINIC_PGM_IDS = ['219', '20', '21', '83', '1', '230', '233'];
function clinicProgram(name) {
  const s = stripTags(name).toUpperCase().replace(/\s+/g, ' ').trim();
  if (!s || /GABA|SPRINGS/.test(s)) return null;
  if (/^PHP\b/.test(s)) return 'PHP';
  if (/^IOP\b/.test(s)) return 'IOP';
  if (s === 'OBOT/OP' || s === 'OBOT / OP') return 'OBOT/OP';
  if (s === 'OBOT') return 'OBOT';
  if (s === 'OP') return 'OP';
  return null;
}
// Payer type, grouped from the payer's name (LightningStep's census feed has no payer-type field).
// CareSource and Arkansas Total Care are Arkansas PASSE plans, which are Medicaid managed care (CareSource PASSE:
// previously confirmed in the project's payer notes; Arkansas Total Care: by name, unverified here).
function payerType(p) {
  const s = stripTags(p);
  if (noPayer(s)) return 'No payer set';
  if (/medicare advantage|bcbs medicare|blue medicare|humana|wellcare|aarp/i.test(s)) return 'Medicare Advantage';
  if (/medicare/i.test(s)) return 'Medicare';
  if (/medicaid/i.test(s)) return 'Medicaid';
  if (/caresource|total care|summit community|empower/i.test(s)) return 'Medicaid PASSE';
  if (/private pay|self.?pay|\bcash\b/i.test(s)) return 'Private pay';
  if (/grant|scholarship|\bsor ?4\b|uams/i.test(s)) return 'Grant or scholarship';
  return 'Commercial';
}
function ageGroup(a) {
  const n = parseInt(stripTags(a), 10);
  if (!(n >= 0 && n < 120)) return 'Age not recorded';
  return n < 18 ? 'Under 18' : n < 26 ? '18 to 25' : n < 35 ? '26 to 34' : n < 45 ? '35 to 44' : n < 55 ? '45 to 54' : n < 65 ? '55 to 64' : '65 and over';
}
const AGE_ORDER = ['Under 18', '18 to 25', '26 to 34', '35 to 44', '45 to 54', '55 to 64', '65 and over', 'Age not recorded'];
const CGROUPS = {
  program: { label: 'Program', key: r => r.program, order: CLINIC_PROGRAMS },
  payer: { label: 'Payer', key: r => payerLabel(r.payor) },
  ptype: { label: 'Payer type', key: r => payerType(r.payor) },
  referral: { label: 'Referral source', key: r => r.referral || 'Not recorded' },
  week: { label: 'Week', key: r => isoD(mondayOf(fromIso(r.date))), byKey: true, range: true },
  month: { label: 'Month', key: r => r.date.slice(0, 7), byKey: true, range: true },
  gender: { label: 'Gender', key: r => r.gender || 'Not recorded', today: true },
  age: { label: 'Age group', key: r => ageGroup(r.age), order: AGE_ORDER, today: true },
  counselor: { label: 'Counselor', key: r => r.counselor || 'Not assigned', today: true }
};
function sortGroups(rows, g, n) {
  if (g.byKey) return rows.sort((a, b) => a.key < b.key ? -1 : a.key > b.key ? 1 : 0);
  if (g.order) return rows.sort((a, b) => { const i = g.order.indexOf(a.key), j = g.order.indexOf(b.key); return (i < 0 ? 99 : i) - (j < 0 ? 99 : j) || n(b) - n(a); });
  return rows.sort((a, b) => n(b) - n(a) || String(a.key).localeCompare(String(b.key)));
}
const progCounts = (prog, order) => (order || CLINIC_PROGRAMS).filter(p => prog[p]).map(p => p + ' ' + prog[p]).join(' · ');
const inside = (k, a, b) => k >= a && k <= b;
// Census over dates: rows are one per person per day on the census ({date, client, program, payor, referral}).
// Average daily census = census days / calendar days (days after today aren't counted). People per week and per month
// are averaged over the whole Monday-to-Sunday weeks and whole months inside the dates; with none, the part shown.
function censusStats(rows, opt) {
  const progs = opt.programs && opt.programs.length ? opt.programs : CLINIC_PROGRAMS;
  const last = opt.todayIso && opt.to > opt.todayIso ? opt.todayIso : opt.to;
  const R = rows.filter(r => r.date && inside(r.date, opt.from, last) && progs.includes(r.program));
  const nDays = Math.max(1, dayDiff(fromIso(last), fromIso(opt.from)) + 1);
  const g = CGROUPS[opt.by] || CGROUPS.program;
  const m = {};
  R.forEach(r => { const k = g.key(r); const x = m[k] || (m[k] = { key: k, days: 0, ppl: new Set(), prog: {} }); x.days++; x.ppl.add(r.client); (x.prog[r.program] = x.prog[r.program] || new Set()).add(r.client); });
  const bucketDays = k => { // calendar days of a week or month bucket that fall inside the dates
    const s = opt.by === 'week' ? fromIso(k) : fromIso(k + '-01'), e = opt.by === 'week' ? addDays(s, 6) : monthEnd(s);
    const a = isoD(s) < opt.from ? fromIso(opt.from) : s, b = isoD(e) > last ? fromIso(last) : e; return Math.max(1, dayDiff(b, a) + 1);
  };
  const rowsOut = Object.values(m).map(x => {
    const prog = {}; Object.keys(x.prog).forEach(p => { prog[p] = x.prog[p].size; });
    const d = g.range ? bucketDays(x.key) : nDays;
    return { key: x.key, label: g.range ? groupLabel(opt.by, x.key, { from: opt.from, to: last }) : x.key, people: x.ppl.size, days: x.days, adc: x.days / d, share: R.length ? x.days / R.length : 0, prog, progText: progCounts(prog) };
  });
  sortGroups(rowsOut, g, r => r.days);
  const people = new Set(R.map(r => r.client)).size;
  const per = (keyOf, full) => {
    const b = {}; R.forEach(r => { const k = keyOf(r); (b[k] = b[k] || new Set()).add(r.client); });
    const keys = Object.keys(b); const whole = keys.filter(full);
    const use = whole.length ? whole : keys;
    return { avg: use.length ? use.reduce((s, k) => s + b[k].size, 0) / use.length : 0, n: use.length, partial: !whole.length };
  };
  const perWeek = per(r => isoD(mondayOf(fromIso(r.date))), k => k >= opt.from && isoD(addDays(fromIso(k), 6)) <= last);
  const perMonth = per(r => r.date.slice(0, 7), k => k + '-01' >= opt.from && isoD(monthEnd(fromIso(k + '-01'))) <= last);
  const byProgram = {}; progs.forEach(p => { const L = R.filter(r => r.program === p); byProgram[p] = { people: new Set(L.map(r => r.client)).size, days: L.length, adc: L.length / nDays }; });
  return { from: opt.from, to: last, nDays, days: R.length, people, adc: R.length / nDays, perWeek, perMonth, rows: rowsOut, byProgram };
}
// Census right now: rows are one per person ({client, program, payor, referral, gender, age, counselor, started})
function censusTodayStats(rows, opt) {
  const progs = opt.programs && opt.programs.length ? opt.programs : CLINIC_PROGRAMS;
  const R = rows.filter(r => progs.includes(r.program));
  const g = CGROUPS[opt.by] && !CGROUPS[opt.by].range ? CGROUPS[opt.by] : CGROUPS.program;
  const m = {};
  R.forEach(r => { const k = g.key(r); const x = m[k] || (m[k] = { key: k, ppl: new Set(), prog: {} }); x.ppl.add(r.client); (x.prog[r.program] = x.prog[r.program] || new Set()).add(r.client); });
  const total = new Set(R.map(r => r.client)).size;
  const rowsOut = Object.values(m).map(x => { const prog = {}; Object.keys(x.prog).forEach(p => { prog[p] = x.prog[p].size; }); return { key: x.key, label: x.key, people: x.ppl.size, share: total ? x.ppl.size / total : 0, prog, progText: progCounts(prog) }; });
  sortGroups(rowsOut, g, r => r.people);
  const byProgram = {}; progs.forEach(p => { byProgram[p] = new Set(R.filter(r => r.program === p).map(r => r.client)).size; });
  const t = opt.todayIso ? fromIso(opt.todayIso) : today0();
  const since = R.map(r => fromIso(r.started)).filter(d => d && d <= t).map(d => dayDiff(t, d));
  return { people: total, rows: rowsOut, byProgram, daysSoFar: since.length ? since.reduce((s, n) => s + n, 0) / since.length : null, daysSoFarN: since.length };
}
// Length of stay from discharges ({date, admitted, client, program, type}): days from admission to discharge, by program.
// Same-day stays (admitted and discharged the same day, usually a correction) are counted but left out of the averages.
// Whole stay joins a "Transfer to Different Level of Care" discharge with the next admission of the same person (within
// 3 days), so a PHP stay that steps down to IOP counts once, from the PHP admission to the final discharge.
const isTransferType = t => /transfer/i.test(stripTags(t));
const avgOf = L => L.length ? L.reduce((s, n) => s + n, 0) / L.length : null;
const medianOf = L => { if (!L.length) return null; const s = L.slice().sort((a, b) => a - b), h = s.length >> 1; return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2; };
function stayStats(dcs, opt) {
  const progs = opt.programs && opt.programs.length ? opt.programs : CLINIC_PROGRAMS;
  const all = dcs.map(d => { const prog = clinicProgram(d.program); const a = fromIso(d.admitted), b = fromIso(d.date); return Object.assign({}, d, { prog, los: a && b ? dayDiff(b, a) : null }); })
    .filter(d => d.prog && d.los != null && d.los >= 0);
  const inR = all.filter(d => inside(d.date, opt.from, opt.to) && progs.includes(d.prog));
  const counted = inR.filter(d => d.los > 0);
  const byProgram = {}; progs.forEach(p => { const L = counted.filter(d => d.prog === p).map(d => d.los); byProgram[p] = { n: inR.filter(d => d.prog === p).length, counted: L.length, avg: avgOf(L), median: medianOf(L) }; });
  const startOf = d => {
    let cur = d, start = fromIso(d.admitted), progsSeen = [d.prog];
    for (let i = 0; i < 10; i++) {
      const a = fromIso(cur.admitted);
      const prev = all.filter(t => t !== cur && t.client && t.client === cur.client && isTransferType(t.type) && t.date <= cur.admitted && dayDiff(a, fromIso(t.date)) <= 3).sort((x, y) => x.date < y.date ? 1 : -1)[0];
      if (!prev) break; cur = prev; start = fromIso(prev.admitted); progsSeen.push(prev.prog);
    }
    return { start, progsSeen };
  };
  const whole = inR.filter(d => !isTransferType(d.type)).map(d => { const s = startOf(d); return { los: dayDiff(fromIso(d.date), s.start), joined: s.progsSeen.length > 1 }; }).filter(w => w.los > 0);
  const types = {}; inR.forEach(d => { const k = isTransferType(d.type) ? 'Moved to another level of care' : (stripTags(d.type).replace(/^discharge\s+/i, '') || 'Type not set'); types[k] = (types[k] || 0) + 1; });
  const L = counted.map(d => d.los);
  return { discharges: inR.length, counted: counted.length, sameDay: inR.length - counted.length, avg: avgOf(L), median: medianOf(L), byProgram, whole: { n: whole.length, joined: whole.filter(w => w.joined).length, avg: avgOf(whole.map(w => w.los)), median: medianOf(whole.map(w => w.los)) }, types };
}
const days1 = n => n == null ? '—' : (Math.round(n * 10) / 10).toLocaleString('en-US') + ' ' + pl(Math.round(n * 10) / 10, 'day', 'days');
const dec1 = n => n == null ? '—' : (Math.round(n * 10) / 10).toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
