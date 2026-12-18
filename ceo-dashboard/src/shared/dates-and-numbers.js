
// ---------- dates, names and the counting rules (no page needed; tests/numbers.test.js checks these) ----------
const pad2 = n => String(n).padStart(2, '0');
const isoD = d => d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
const fromIso = s => { const m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };
const stripTags = s => String(s == null ? '' : s).replace(/<br\s*\/?>/gi, ' | ').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#0?39;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
// MM/DD/YYYY (with or without a time after it) or YYYY-MM-DD, to a local date
const parseDate = s => { s = stripTags(s); let m = s.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/); if (m) return new Date(+m[3], +m[1] - 1, +m[2]); m = s.match(/(\d{4})-(\d{2})-(\d{2})/); if (m) return new Date(+m[1], +m[2] - 1, +m[3]); return null; };
const toIso = s => { const d = parseDate(s); return d ? isoD(d) : ''; };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const dayDiff = (a, b) => Math.round((a - b) / 864e5);
// The clinic's date (Central time) as a local-midnight Date (0.7.0). The clinic, the web app's server and the connector
// all count days in Central time, so someone reading in New York just after midnight still sees the clinic's day.
const CLINIC_TZ = 'America/Chicago';
const today0 = () => { try { const p = new Intl.DateTimeFormat('en-CA', { timeZone: CLINIC_TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()).split('-').map(Number); if (p.length === 3 && p.every(Number.isFinite)) return new Date(p[0], p[1] - 1, p[2]); } catch (e) { /* no time zone data */ } const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const isWeekday = d => d.getDay() !== 0 && d.getDay() !== 6;
const prevWeekday = d => { let x = addDays(d, -1); while (!isWeekday(x)) x = addDays(x, -1); return x; };
const mondayOf = d => addDays(d, -((d.getDay() + 6) % 7));
const monthStart = d => new Date(d.getFullYear(), d.getMonth(), 1);
const monthEnd = d => new Date(d.getFullYear(), d.getMonth() + 1, 0);
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const shortDate = d => MONTHS[d.getMonth()].slice(0, 3) + ' ' + d.getDate();
const longDate = d => DAYS[d.getDay()] + ', ' + MONTHS[d.getMonth()] + ' ' + d.getDate();
const usDate = d => pad2(d.getMonth() + 1) + '/' + pad2(d.getDate()) + '/' + d.getFullYear();
const time12 = d => { let h = d.getHours(); const ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12; return h + ':' + pad2(d.getMinutes()) + ' ' + ap; };
const pl = (n, one, many) => n === 1 ? one : many;
const fmtN = n => (+n || 0).toLocaleString('en-US');
const money0 = n => '$' + Math.round(+n || 0).toLocaleString('en-US');
const numOf = v => { const n = parseFloat(stripTags(v).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? 0 : n; };
const pct = (a, b) => b ? Math.round(100 * a / b) + '%' : '—';

// "Last, First M" -> "First M Last". Other forms come back as they are.
function fullName(s) { s = stripTags(s); const i = s.indexOf(','); if (i < 0) return s; const last = s.slice(0, i).trim(), first = s.slice(i + 1).trim(); return (first + ' ' + last).trim(); }
const nameKey = s => fullName(s).toLowerCase().replace(/[^a-z ]/g, '').replace(/\s+/g, ' ').trim();
// Test and demo patients are left out of every count (Demo Wizardtest, Demo Apitest, Test Lady, Testmedicaid Donotbill...)
const isTestName = s => /\bdemo\b|\btest\b|testmedicaid|donotbill|\w+test\b|tamaracheck/i.test(stripTags(s));
const noPayer = p => !p || /payor not set/i.test(p);
const payerLabel = p => noPayer(p) ? 'No payer set' : p;

// The four periods on the top bar. "Yesterday" is the last weekday (on a Monday it is Friday).
function periodRange(key, now) {
  const t = now ? new Date(now) : today0(); t.setHours(0, 0, 0, 0);
  if (key === 'yesterday') { const d = prevWeekday(t); const exact = dayDiff(t, d) === 1; return { key, label: 'Yesterday', from: isoD(d), to: isoD(d), line: longDate(d) + (exact ? '' : ' (the last weekday)') }; }
  if (key === 'week') { const m = mondayOf(t); return { key, label: 'This week', from: isoD(m), to: isoD(t), line: (isoD(m) === isoD(t) ? longDate(t) : shortDate(m) + ' to ' + shortDate(t)) }; }
  if (key === 'last') { const s = monthStart(addDays(monthStart(t), -1)); const e = monthEnd(s); return { key, label: 'Last month', from: isoD(s), to: isoD(e), line: MONTHS[s.getMonth()] + ' ' + s.getFullYear() }; }
  const s = monthStart(t); return { key: 'month', label: 'This month', from: isoD(s), to: isoD(t), line: shortDate(s) + ' to ' + shortDate(t) };
}
const PERIOD_KEYS = ['yesterday', 'week', 'month', 'last'];

// Every weekday from..to (ISO strings), as ISO strings
function weekdaysBetween(from, to) { const out = []; let d = fromIso(from); const e = fromIso(to); while (d && e && d <= e) { if (isWeekday(d)) out.push(isoD(d)); d = addDays(d, 1); } return out; }
// Days the clinic is closed (Mendy's pick, 16 Dec 2026): New Year's Day, Memorial Day, July 4, Labor Day,
// Thanksgiving and the day after, Christmas Eve and Christmas. A Saturday holiday is kept the Friday before and a
// Sunday holiday the Monday after; Christmas Eve counts only on a weekday. A holiday with anyone marked present
// is treated as an open day (summarize checks the marks), so an unexpected open day is never hidden.
function nthDow(y, mo, dow, n) {
  if (n > 0) { const d = new Date(y, mo, 1); d.setDate(1 + (dow - d.getDay() + 7) % 7 + 7 * (n - 1)); return d; }
  const d = new Date(y, mo + 1, 0); d.setDate(d.getDate() - (d.getDay() - dow + 7) % 7); return d;
}
const HOLIDAY_CACHE = {};
function holidaysOf(y) {
  if (HOLIDAY_CACHE[y]) return HOLIDAY_CACHE[y];
  const m = {}; const add = (d, name) => { const k = isoD(d); m[k] = m[k] ? m[k] + ' and ' + name : name; };
  const fixed = (mo, da, name) => { const d = new Date(y, mo, da), w = d.getDay(); if (w === 6) add(addDays(d, -1), name + ' (observed)'); else if (w === 0) add(addDays(d, 1), name + ' (observed)'); else add(d, name); };
  fixed(0, 1, 'New Year’s Day');
  add(nthDow(y, 4, 1, -1), 'Memorial Day');
  fixed(6, 4, 'July 4');
  add(nthDow(y, 8, 1, 1), 'Labor Day');
  const tg = nthDow(y, 10, 4, 4); add(tg, 'Thanksgiving'); add(addDays(tg, 1), 'Day after Thanksgiving');
  // Mendy, 17 Dec 2026: when Christmas is on a Saturday (2027, 2032) it's kept Friday the 24th and Christmas Eve moves to
  // Thursday the 23rd, so the clinic still closes two days.
  if (new Date(y, 11, 25).getDay() === 6) add(new Date(y, 11, 23), 'Christmas Eve (observed)');
  else if (isWeekday(new Date(y, 11, 24))) add(new Date(y, 11, 24), 'Christmas Eve');
  fixed(11, 25, 'Christmas');
  return (HOLIDAY_CACHE[y] = m);
}
// The holiday name for an ISO day, or '' (New Year's Day kept on Dec 31 sits in the next year's list)
function holidayName(iso) { const y = +String(iso).slice(0, 4); if (!y) return ''; return holidaysOf(y)[iso] || holidaysOf(y + 1)[iso] || ''; }
const closedLine = L => L.map(d => shortDate(fromIso(d)) + ' (' + holidayName(d) + ')').join(', ');
// Month pieces from..to: [[from,to],...], each inside one calendar month
function monthPieces(from, to) { const out = []; let s = fromIso(from); const e = fromIso(to); while (s && e && s <= e) { const me = monthEnd(s); const pe = me < e ? me : e; out.push([isoD(s), isoD(pe)]); s = addDays(me, 1); } return out; }

const inRange = (r, from, to) => r.date >= from && r.date <= to;
const distinct = (L, f) => new Set(L.map(f)).size;

// att: attended rows {date, mrn, name, program, payor, charged}; cen: census rows {date, mrn, name, program, payor}
// todayIso: days on or after it are "not finished yet" (not flagged as unmarked)
function summarize(att, cen, from, to, todayIso) {
  const A = att.filter(r => inRange(r, from, to)), C = cen.filter(r => inRange(r, from, to));
  const attByDay = {}, cenByDay = {};
  A.forEach(r => { attByDay[r.date] = (attByDay[r.date] || 0) + 1; });
  C.forEach(r => { cenByDay[r.date] = (cenByDay[r.date] || 0) + 1; });
  const wd = weekdaysBetween(from, to);
  const markedDays = new Set(Object.keys(attByDay));
  const closed = wd.filter(d => !markedDays.has(d) && holidayName(d));
  const unmarked = wd.filter(d => (!todayIso || d < todayIso) && (cenByDay[d] || 0) > 0 && !markedDays.has(d) && !holidayName(d));
  const todayOpen = !!todayIso && wd.includes(todayIso) && !markedDays.has(todayIso) && (cenByDay[todayIso] || 0) > 0 && !holidayName(todayIso);
  // The rate counts finished days only: today is left out until it's over (one mark this morning would otherwise put
  // all of today's census in the count). Weekdays with nobody marked are left out too; they're listed in unmarked.
  const rateDays = new Set([...markedDays].filter(d => !todayIso || d < todayIso));
  const rateBase = C.filter(r => rateDays.has(r.date)).length, rateAtt = A.filter(r => rateDays.has(r.date)).length;
  const charged = A.filter(r => r.charged).length;
  return {
    from, to, attended: A.length, people: distinct(A, r => r.mrn), charged, noCharge: A.length - charged,
    census: C.length, censusPeople: distinct(C, r => r.mrn), rateBase, rateAtt, rate: rateBase ? rateAtt / rateBase : null,
    unmarked, closed, todayOpen, attByDay, cenByDay, weekdays: wd,
    byProgram: groupRows(A, C, 'program', rateDays), byPayer: groupRows(A, C, 'payer', rateDays)
  };
}

const GROUPS = {
  payer: { label: 'Payer', key: r => payerLabel(r.payor), sort: 'count' },
  program: { label: 'Program', key: r => r.program, sort: 'count' },
  week: { label: 'Week', key: r => isoD(mondayOf(fromIso(r.date))), sort: 'key' },
  month: { label: 'Month', key: r => r.date.slice(0, 7), sort: 'key' },
  day: { label: 'Day', key: r => r.date, sort: 'key' },
  person: { label: 'Person', key: r => r.mrn, sort: 'count' }
};
function groupLabel(by, key, ctx) {
  if (by === 'week') { const m = fromIso(key); let s = m, e = addDays(m, 6); if (ctx && ctx.from && isoD(s) < ctx.from) s = fromIso(ctx.from); if (ctx && ctx.to && isoD(e) > ctx.to) e = fromIso(ctx.to); return isoD(s) === isoD(e) ? DAYS[s.getDay()].slice(0, 3) + ' ' + shortDate(s) : shortDate(s) + ' to ' + (s.getMonth() === e.getMonth() ? e.getDate() : shortDate(e)); }
  if (by === 'month') { const d = fromIso(key + '-01'); return MONTHS[d.getMonth()] + ' ' + d.getFullYear(); }
  if (by === 'day') { const d = fromIso(key); return DAYS[d.getDay()].slice(0, 3) + ' ' + shortDate(d); }
  if (by === 'person') return (ctx && ctx.names && ctx.names[key]) || key;
  return key;
}
// One row per group: attended days, people, census days, charged, no charge yet, showed-up rate
function groupRows(A, C, by, markedDays, ctx) {
  const g = GROUPS[by]; if (!g) throw new Error('unknown split ' + by);
  const m = {}; const names = Object.assign({}, ctx && ctx.names);
  const get = k => m[k] || (m[k] = { key: k, att: 0, attMarked: 0, ppl: new Set(), cen: 0, cenMarked: 0, chg: 0 });
  A.forEach(r => { const x = get(g.key(r)); x.att++; if (!markedDays || markedDays.has(r.date)) x.attMarked++; x.ppl.add(r.mrn); if (r.charged) x.chg++; if (r.name) names[r.mrn] = r.name; });
  C.forEach(r => { const x = get(g.key(r)); x.cen++; if (!markedDays || markedDays.has(r.date)) x.cenMarked++; if (r.name && !names[r.mrn]) names[r.mrn] = r.name; });
  const lc = Object.assign({}, ctx, { names });
  const rows = Object.values(m).map(x => ({ key: x.key, label: groupLabel(by, x.key, lc) + (by === 'day' && !x.att && holidayName(x.key) ? ' · Closed, ' + holidayName(x.key) : ''), att: x.att, ppl: x.ppl.size, cen: x.cen, chg: x.chg, gap: x.att - x.chg, rate: x.cenMarked ? x.attMarked / x.cenMarked : null }));
  if (g.sort === 'key') rows.sort((a, b) => a.key < b.key ? -1 : a.key > b.key ? 1 : 0);
  else rows.sort((a, b) => b.att - a.att || b.cen - a.cen || String(a.label).localeCompare(String(b.label)));
  return rows;
}
// Full report for any dates, programs and split
function buildReport(att, cen, opt) {
  const progOk = r => !opt.programs || opt.programs.includes(r.program);
  const A = att.filter(r => inRange(r, opt.from, opt.to) && progOk(r)), C = cen.filter(r => inRange(r, opt.from, opt.to) && progOk(r));
  const marked = new Set(A.map(r => r.date).filter(d => !opt.todayIso || d < opt.todayIso)); // finished days with marks
  const rows = groupRows(A, C, opt.by, marked, { from: opt.from, to: opt.to });
  const rateBase = C.filter(r => marked.has(r.date)).length, rateAtt = A.filter(r => marked.has(r.date)).length;
  const charged = A.filter(r => r.charged).length;
  return { rows, total: { att: A.length, ppl: distinct(A, r => r.mrn), cen: C.length, chg: charged, gap: A.length - charged, rateAtt, rateBase, rate: rateBase ? rateAtt / rateBase : null } };
}
// Who was on the PHP/IOP list for a day and whether they were marked: enrolled and attended are names ("Last, First")
function checkInBoard(enrolled, attended) {
  const att = new Map(attended.map(r => [nameKey(r.name), r]));
  const out = { PHP: { marked: [], open: [] }, IOP: { marked: [], open: [] }, extra: [] };
  const seen = new Set();
  enrolled.forEach(r => { const k = nameKey(r.name); const p = out[r.program]; if (!p || seen.has(r.program + '|' + k)) return; seen.add(r.program + '|' + k); (att.has(k) ? p.marked : p.open).push(fullName(r.name)); });
  attended.forEach(r => { const k = nameKey(r.name); if (!seen.has(r.program + '|' + k) && out[r.program]) { out[r.program].marked.push(fullName(r.name)); seen.add(r.program + '|' + k); } });
  ['PHP', 'IOP'].forEach(p => { out[p].marked.sort(); out[p].open.sort(); });
  return out;
}
