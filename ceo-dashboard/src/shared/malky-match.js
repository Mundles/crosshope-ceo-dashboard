// ---------- checked against Malky's master billing sheet (0.6.0, web app only) ----------
// Abigail trusts Malky's sheet ("CROSS HOPE" in Malky's OneDrive) as much as LightningStep. The web app's server reads
// it read only and sends her PHP and IOP lines: { d: date, n: the name as she typed it, p: 'PHP' | 'IOP' | 'PHP or IOP',
// i: insurance as she typed it, u: true when the date is unclear (3.3 could be March 3 or March 30) }, and in M.other her
// other lines { d, n, c: the code she typed, like 90837 } so a missing day can say what she logged instead.
//
// The rules (Mendy, 17 Dec 2026):
//  - An attended day in LightningStep is VERIFIED when her sheet has a PHP or IOP line for the same person on the same
//    date, in the same program.
//  - She is often a day or more behind, or waiting on a payment. Days after the last date she has entered are
//    "not entered yet", never "missing".
//  - Anything her sheet doesn't cover stays LightningStep only.
// Names: she types them by hand (apostrophes and hyphens dropped, a first name spelled another way, sometimes last name first),
// so a name on her sheet is matched to LightningStep's names for the same stretch: letters only, either order, small
// spelling differences allowed, and only when one LightningStep name is clearly the best. No match: listed, not guessed.
function jaroWinkler(a, b) {
  if (a === b) return 1; if (!a || !b) return 0;
  const w = Math.max(0, Math.floor(Math.max(a.length, b.length) / 2) - 1), am = new Array(a.length).fill(false), bm = new Array(b.length).fill(false);
  let m = 0; for (let i = 0; i < a.length; i++) for (let j = Math.max(0, i - w); j < Math.min(b.length, i + w + 1); j++) if (!bm[j] && a[i] === b[j]) { am[i] = bm[j] = true; m++; break; }
  if (!m) return 0;
  let t = 0, k = 0; for (let i = 0; i < a.length; i++) if (am[i]) { while (!bm[k]) k++; if (a[i] !== b[k]) t++; k++; }
  const jaro = (m / a.length + m / b.length + (m - t / 2) / m) / 3;
  let p = 0; while (p < 4 && a[p] && a[p] === b[p]) p++;
  return jaro + p * 0.1 * (1 - jaro);
}
const nameParts = s => fullName(s).toLowerCase().replace(/['’`.]/g, '').replace(/[^a-z]+/g, ' ').replace(/\b(jr|sr|ii|iii|iv)\b/g, ' ').trim().split(/\s+/).filter(Boolean);
// How well a name on her sheet fits a LightningStep name: 0 (no) to 1 (same). Tries her order and the reverse.
function malkyNameScore(theirs, ours) {
  const m = nameParts(theirs), l = nameParts(ours);
  if (m.length < 2 || l.length < 2) return 0;
  const lLast = l[l.length - 1], lFirst = l.slice(0, -1).join(''), lFirst1 = l[0];
  let best = 0;
  [[m.slice(0, -1).join(''), m[0], m[m.length - 1], 0], [m.slice(1).join(''), m[1], m[0], 0.02]].forEach(([first, first1, last, cost]) => {
    const ls = Math.max(jaroWinkler(last, lLast), l.length > 2 ? jaroWinkler(last, l.slice(-2).join('')) : 0);
    const fs = Math.max(jaroWinkler(first, lFirst), jaroWinkler(first1, lFirst1), jaroWinkler(first, lFirst1));
    if ((ls >= 0.88 && fs >= 0.7) || (ls >= 0.8 && fs >= 0.93)) best = Math.max(best, 0.55 * ls + 0.45 * fs - cost);
  });
  return best;
}
// Her names -> LightningStep name keys. ours: LightningStep names. Returns Map(her name -> key or null).
function malkyNameMap(theirs, ours) {
  const keys = [...new Set(ours.map(nameKey).filter(Boolean))]; const byKey = new Map(ours.map(n => [nameKey(n), n]));
  const out = new Map();
  [...new Set(theirs)].forEach(t => {
    const k = nameKey(t).replace(/\s+/g, ' ');
    if (byKey.has(k)) { out.set(t, k); return; }
    const scored = keys.map(key => [key, malkyNameScore(t, byKey.get(key))]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]);
    out.set(t, scored.length && (scored.length === 1 || scored[0][1] - scored[1][1] >= 0.03) ? scored[0][0] : null);
  });
  return out;
}
// Payer families, so "Ambetter" on her sheet agrees with "Ambetter from Arkansas Health & Wellness" in LightningStep.
// A bare "PASSE" on her sheet fits either PASSE plan. Unknown names aren't compared.
function payerFamily(s) {
  s = stripTags(s).toLowerCase(); if (!s) return null;
  if (/blue ?cross|bcbs|\bblue\b|anthem/.test(s)) return 'BCBS';
  if (/ambetter|health ?(&|and) ?wellness|centene/.test(s)) return 'Ambetter';
  if (/caresource/.test(s)) return 'CareSource';
  if (/total ?care|\batc\b/.test(s)) return 'Arkansas Total Care';
  if (/summit/.test(s)) return 'Summit';
  if (/passe/.test(s)) return 'PASSE';
  if (/aetna/.test(s)) return 'Aetna'; if (/humana/.test(s)) return 'Humana'; if (/united|uhc|optum/.test(s)) return 'UnitedHealthcare'; if (/cigna/.test(s)) return 'Cigna';
  if (/medicaid/.test(s)) return 'Medicaid'; if (/medicare/.test(s)) return 'Medicare'; if (/tricare/.test(s)) return 'Tricare';
  if (/private|self ?pay|cash/.test(s)) return 'Private pay';
  return null;
}
const PASSE_PLANS = ['CareSource', 'Arkansas Total Care', 'Summit'];
const samePayer = (a, b) => !a || !b || a === b || (a === 'PASSE' && PASSE_PLANS.includes(b)) || (b === 'PASSE' && PASSE_PLANS.includes(a));
const sameProgram = (ours, theirs) => theirs === 'PHP or IOP' || theirs === ours;

// att, cen: LightningStep attended and census rows (any dates; the names give the roster). M: { rows, enteredThrough }.
// Checks attended days from..to. Returns counts and the lists the dashboard shows.
function malkyCheck(att, cen, M, from, to) {
  const through = M && M.enteredThrough; const rows = (M && M.rows) || [];
  const other = (M && M.other) || []; // her other codes that day (90837 and the like), 0.6.2
  const names = malkyNameMap(rows.map(r => r.n).concat(other.map(r => r.n)), att.map(r => r.name).concat(cen.map(r => r.name)));
  const otherBy = new Map(); other.forEach(r => { const k = names.get(r.n); if (!k) return; const key = k + '|' + r.d; if (!otherBy.has(key)) otherBy.set(key, []); if (!otherBy.get(key).includes(r.c)) otherBy.get(key).push(r.c); });
  const lsName = new Map(); att.concat(cen).forEach(r => { const k = nameKey(r.name); if (!lsName.has(k)) lsName.set(k, fullName(r.name)); });
  const theirs = new Map(); const inP = d => d >= from && d <= to;
  rows.forEach(r => { if (r.u || !inP(r.d)) return; const k = names.get(r.n); if (!k) return; const key = k + '|' + r.d; if (!theirs.has(key)) theirs.set(key, []); theirs.get(key).push(r); });
  const onCensus = new Set(cen.map(r => nameKey(r.name) + '|' + r.date));
  const seen = new Set(); const days = []; const payerDiff = new Map(); const byPerson = new Map();
  att.filter(r => inP(r.date)).forEach(r => {
    const k = nameKey(r.name), key = k + '|' + r.date; if (seen.has(key)) return; seen.add(key);
    const lines = theirs.get(key) || []; let state;
    if (!through || r.date > through) state = 'later';
    else if (!lines.length) state = 'missing';
    else state = lines.some(l => sameProgram(r.program, l.p)) ? 'verified' : 'program';
    const line = lines.find(l => sameProgram(r.program, l.p)) || lines[0] || null;
    days.push({ date: r.date, name: fullName(r.name), key: k, program: r.program, payor: r.payor, state, theirs: line, otherCodes: otherBy.get(key) || [] });
    if (line) { const a = payerFamily(r.payor), b = payerFamily(line.i); if (!samePayer(a, b)) { const pk = k + '|' + a + '|' + b; const x = payerDiff.get(pk) || { name: fullName(r.name), ours: payerLabel(r.payor), theirs: line.i, days: 0 }; x.days++; payerDiff.set(pk, x); } }
    if (state !== 'later') { const p = byPerson.get(k) || { verified: 0, checked: 0 }; p.checked++; if (state === 'verified') p.verified++; byPerson.set(k, p); }
  });
  const extra = []; const notMatched = new Map(); let unclear = 0;
  rows.forEach(r => {
    if (!inP(r.d)) return; if (r.u) { unclear++; return; }
    const k = names.get(r.n);
    if (!k) { const x = notMatched.get(r.n) || { name: r.n, lines: 0 }; x.lines++; notMatched.set(r.n, x); return; }
    if (seen.has(k + '|' + r.d)) return;
    extra.push({ date: r.d, name: lsName.get(k) || r.n, theirName: r.n, program: r.p, insurance: r.i, why: onCensus.has(k + '|' + r.d) ? 'On the census that day, not marked attended' : 'Not on LightningStep’s census that day' });
  });
  const count = s => days.filter(d => d.state === s).length;
  const people = new Set(days.map(d => d.key)), peopleChecked = [...byPerson.values()];
  return {
    through, days, byPerson, extra: extra.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.name.localeCompare(b.name)),
    notMatched: [...notMatched.values()].sort((a, b) => b.lines - a.lines), payerDiff: [...payerDiff.values()].sort((a, b) => b.days - a.days), unclear,
    n: { attended: days.length, verified: count('verified'), missing: count('missing'), later: count('later'), program: count('program'), extra: extra.length,
      people: people.size, peopleChecked: peopleChecked.filter(p => p.checked).length, peopleVerified: peopleChecked.filter(p => p.checked && p.verified === p.checked).length }
  };
}
