
// ---------- compared with the stretch before (Abigail, through Mendy, 17 Dec 2026: "compared with last month") ----------
// Each tile gets a small line: up or down from the same stretch before, and which dates were compared.
//   This month so far  -> the same days last month (Dec 1 to 16 vs Nov 1 to 16)
//   A whole month      -> the month before (November vs October)
//   This week so far   -> the same days last week
//   One day            -> the same weekday a week before
//   Last 3 months      -> the 3 months before, same days
//   Your own dates     -> the same number of days just before (up to about 3 months)
//   Year to date       -> no line: LightningStep has no CrossHope history from last year to compare with.
// Attendance counts change during the day, so a stretch that includes today compares finished days only
// (through yesterday), and the line says which dates.
const sameMonthDay = (d, k) => { const t = new Date(d.getFullYear(), d.getMonth() + k, 1); return new Date(t.getFullYear(), t.getMonth(), Math.min(d.getDate(), monthEnd(t).getDate())); };
// "Nov 1 to 16", "Nov 1", "Nov 28 to Dec 4", with the year when it isn't this year
function spanLabel(from, to) {
  const a = fromIso(from), b = fromIso(to); const y = new Date().getFullYear();
  const s = isoD(a) === isoD(b) ? shortDate(a) : shortDate(a) + ' to ' + (a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear() ? b.getDate() : shortDate(b));
  return s + (b.getFullYear() !== y || a.getFullYear() !== b.getFullYear() ? ', ' + b.getFullYear() : '');
}
// key: yesterday, week, month, last, last3, ytd, or anything else for your own dates. Returns {from, to, label} or null.
function priorRange(key, from, to) {
  const F = fromIso(from), T = fromIso(to); if (!F || !T || F > T) return null;
  const out = (a, b, label) => ({ from: isoD(a), to: isoD(b), label: label || spanLabel(isoD(a), isoD(b)) });
  if (key === 'ytd') return null;
  if (key === 'yesterday' || key === 'week') return out(addDays(F, -7), addDays(T, -7));
  if (key === 'month') return out(sameMonthDay(F, -1), sameMonthDay(T, -1));
  if (key === 'last') { const a = monthStart(addDays(F, -1)); return out(a, monthEnd(a), MONTHS[a.getMonth()] + (a.getFullYear() !== new Date().getFullYear() ? ' ' + a.getFullYear() : '')); }
  if (key === 'last3') return out(sameMonthDay(F, -3), sameMonthDay(T, -3));
  const n = dayDiff(T, F) + 1; if (n > 93) return null;
  return out(addDays(F, -n), addDays(F, -1));
}
// The finished part of a stretch: through yesterday when it reaches today. null when nothing is finished yet.
function finishedPart(from, to, todayIso) {
  if (to < todayIso) return { from, to, live: false };
  const y = isoD(addDays(fromIso(todayIso), -1)); return y < from ? null : { from, to: y, live: true };
}
// The words for one line. o: {label (what it is compared with), good: 'up'|'down'|null, fmt, pts (a rate: change in
// points), dec (one decimal), sub (the line under it)}. kind: good, bad, flat (neither way is better) or same.
function cmpWords(now, before, o) {
  if (now == null || before == null || !isFinite(now) || !isFinite(before)) return null;
  const f = o.fmt || fmtN; let d, amt;
  if (o.pts) { d = Math.round(now * 100) - Math.round(before * 100); amt = Math.abs(d) + ' ' + (Math.abs(d) === 1 ? 'point' : 'points'); }
  else if (o.dec) { d = Math.round(now * 10) - Math.round(before * 10); amt = f(Math.abs(d) / 10); d = d / 10; }
  else { d = Math.round(now) - Math.round(before); amt = f(Math.abs(d)) + (before >= 10 ? ' (' + Math.round(100 * Math.abs(d) / before) + '%)' : ''); }
  const sub = o.sub || 'vs ' + o.label;
  if (!d) return { kind: 'same', arrow: '=', main: 'Same as before (' + f(before) + ')', sub };
  const up = d > 0, kind = o.good === 'up' ? (up ? 'good' : 'bad') : o.good === 'down' ? (up ? 'bad' : 'good') : 'flat';
  return { kind, arrow: up ? '▲' : '▼', main: (up ? 'Up ' : 'Down ') + amt + ' from ' + f(before), sub };
}
