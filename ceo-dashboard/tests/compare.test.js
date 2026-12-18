// Compared with the stretch before (0.4.0), made-up numbers only
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const C = require(path.join(__dirname, '..', '..', 'ceo-dashboard.user.js'));
const thisYear = new Date().getFullYear();

test('the stretch before', () => {
  // month so far: the same days last month
  assert.deepStrictEqual(C.priorRange('month', thisYear + '-12-01', thisYear + '-12-16'), { from: thisYear + '-11-01', to: thisYear + '-11-16', label: 'Nov 1 to 16' });
  // a short month: Mar 31 compares with the last day of February
  assert.deepStrictEqual(C.priorRange('month', '2027-03-01', '2027-03-31').to, '2027-02-28');
  // a whole month: the month before, by name
  assert.deepStrictEqual(C.priorRange('last', thisYear + '-11-01', thisYear + '-11-30'), { from: thisYear + '-10-01', to: thisYear + '-10-31', label: 'October' });
  // January's month before is last December, with the year
  assert.strictEqual(C.priorRange('last', '2027-01-01', '2027-01-31').label, 'December' + (thisYear !== 2026 ? ' 2026' : ''));
  assert.strictEqual(C.priorRange('last', '2027-01-01', '2027-01-31').from, '2026-12-01');
  // week and day: 7 days back
  assert.deepStrictEqual([C.priorRange('week', '2026-12-14', '2026-12-16').from, C.priorRange('week', '2026-12-14', '2026-12-16').to], ['2026-12-07', '2026-12-09']);
  assert.strictEqual(C.priorRange('yesterday', '2026-12-16', '2026-12-16').to, '2026-12-09');
  // last 3 months: 3 months back, same days
  assert.deepStrictEqual([C.priorRange('last3', '2026-10-01', '2026-12-16').from, C.priorRange('last3', '2026-10-01', '2026-12-16').to], ['2026-07-01', '2026-09-16']);
  // own dates: the same number of days just before; over 3 months gets none; year to date gets none
  assert.deepStrictEqual([C.priorRange('dates', '2026-11-10', '2026-11-19').from, C.priorRange('dates', '2026-11-10', '2026-11-19').to], ['2026-10-31', '2026-11-09']);
  assert.strictEqual(C.priorRange('dates', '2026-01-01', '2026-06-30'), null);
  assert.strictEqual(C.priorRange('ytd', '2026-01-01', '2026-12-16'), null);
  assert.strictEqual(C.priorRange('month', '2026-12-16', '2026-12-01'), null);
});

test('finished days only when the stretch reaches today', () => {
  assert.deepStrictEqual(C.finishedPart('2026-12-01', '2026-12-17', '2026-12-17'), { from: '2026-12-01', to: '2026-12-16', live: true });
  assert.deepStrictEqual(C.finishedPart('2026-11-01', '2026-11-30', '2026-12-17'), { from: '2026-11-01', to: '2026-11-30', live: false });
  assert.strictEqual(C.finishedPart('2026-12-01', '2026-12-01', '2026-12-01'), null); // the 1st: nothing finished yet
});

test('the words on the line', () => {
  let w = C.cmpWords(116, 107, { good: 'up', label: 'Nov 1 to 16' });
  assert.deepStrictEqual(w, { kind: 'good', arrow: '▲', main: 'Up 9 (8%) from 107', sub: 'vs Nov 1 to 16' });
  w = C.cmpWords(98, 107, { good: 'up', label: 'October' }); assert.strictEqual(w.kind, 'bad'); assert.strictEqual(w.main, 'Down 9 (8%) from 107');
  w = C.cmpWords(3, 5, { good: 'down', label: 'October' }); assert.strictEqual(w.kind, 'good'); assert.strictEqual(w.main, 'Down 2 from 5'); // no percent under 10
  w = C.cmpWords(12, 10, { label: 'October' }); assert.strictEqual(w.kind, 'flat');
  w = C.cmpWords(0.86, 0.82, { pts: true, good: 'up', fmt: v => Math.round(100 * v) + '%', sub: 'Dec 1 to 16 vs Nov 1 to 16' });
  assert.deepStrictEqual(w, { kind: 'good', arrow: '▲', main: 'Up 4 points from 82%', sub: 'Dec 1 to 16 vs Nov 1 to 16' });
  w = C.cmpWords(0.861, 0.858, { pts: true, good: 'up', fmt: v => Math.round(100 * v) + '%', label: 'x' }); assert.strictEqual(w.kind, 'same'); // both 86%
  w = C.cmpWords(106.73, 98.46, { dec: true, good: 'up', fmt: v => v.toFixed(1), label: 'October' }); assert.strictEqual(w.main, 'Up 8.2 from 98.5');
  w = C.cmpWords(110, 110, { good: 'up', label: 'October' }); assert.strictEqual(w.kind, 'same'); assert.strictEqual(w.main, 'Same as before (110)');
  assert.strictEqual(C.cmpWords(null, 5, { label: 'x' }), null); assert.strictEqual(C.cmpWords(5, undefined, { label: 'x' }), null);
});

// Board summary: two made-up months, November against October 2026
test('board summary figures', () => {
  const days = (from, n) => { const out = []; const d = C.fromIso(from); for (let i = 0; i < n; i++) { const x = new Date(d); x.setDate(d.getDate() + i); out.push(C.isoD(x)); } return out; };
  const cen = [].concat(
    days('2026-10-01', 31).map(date => ({ date, client: 'A', program: 'PHP', payor: 'BCBS Arkansas' })),
    days('2026-11-01', 30).map(date => ({ date, client: 'A', program: 'PHP', payor: 'BCBS Arkansas' })),
    days('2026-11-01', 30).map(date => ({ date, client: 'B', program: 'OP', payor: 'Medicaid Arkansas' })));
  const wk = d => { const x = C.fromIso(d).getDay(); return x > 0 && x < 6; };
  const cenPI = cen.filter(r => r.program === 'PHP').map(r => ({ date: r.date, mrn: 'A', name: 'A', program: 'PHP', payor: r.payor }));
  // October: A attended every weekday; November: every weekday but Nov 2
  const att = cenPI.filter(r => wk(r.date) && r.date !== '2026-11-02').map(r => Object.assign({ charged: r.date < '2026-11-01' }, r));
  const adm = [{ date: '2026-11-01', program: 'OP', client: 'B' }, { date: '2026-10-01', program: 'PHP', client: 'A' }, { date: '2026-11-05', program: 'OBOT/OP - Gaba/Springs', client: 'G' }];
  const dcs = [{ date: '2026-10-21', admitted: '2026-10-01', program: 'PHP', type: 'Discharge Successful', client: 'Z' }];
  const S = C.boardFigures({ cen, att, cenPI, adm, dcs, cur: { from: '2026-11-01', to: '2026-11-30' }, prev: { from: '2026-10-01', to: '2026-10-31' }, todayIso: '2026-12-17' });
  const row = (title, label) => S.find(s => s.title === title).rows.find(r => r[0].trim() === label);
  const cs = 'Census, all clinic programs';
  assert.deepStrictEqual(row(cs, 'Average daily census').slice(1, 3), [2, 1]);
  assert.deepStrictEqual(row(cs, 'People served').slice(1, 3), [2, 1]);
  assert.deepStrictEqual(row(cs, 'New admissions').slice(1, 3), [1, 1]); // the Gaba/Springs admission is left out
  assert.deepStrictEqual(row(cs, 'Average stay, PHP and IOP').slice(1, 3), [null, 20]);
  const ga = 'Group attendance, PHP and IOP';
  assert.deepStrictEqual(row(ga, 'Attended days').slice(1, 3), [20, 22]);
  // Nov 2 has nobody marked at all, so it's a weekday nobody marked, not an absence (the rate leaves it out)
  assert.strictEqual(row(ga, 'Showed up (attended of weekday census days)')[1], 1);
  assert.deepStrictEqual(row(ga, 'Weekdays nobody marked').slice(1, 3), [1, 0]);
  assert.strictEqual(row(ga, 'Showed up (attended of weekday census days)')[2], 1);
  assert.deepStrictEqual(row(ga, 'Attended days charged so far').slice(1, 3).concat(row(ga, 'Attended days charged so far')[5]), [0, 22, true]);
  assert.deepStrictEqual(row('Census days by payer type (share)', 'Medicaid').slice(1, 3), [0.5, 0]);
  assert.deepStrictEqual(row('How people left (discharges by type)', 'Successful').slice(1, 3), [0, 1]);
  assert.strictEqual(C.boardChange(20, 22, 'n'), '−2 (9%)'); assert.strictEqual(C.boardChange(0.95, 1, 'pct'), '−5 points');
  assert.strictEqual(C.boardChange(2, 1, 'dec'), '+1.0'); assert.strictEqual(C.boardChange(5, 5, 'n'), 'No change'); assert.strictEqual(C.boardChange(null, 20, 'days'), '—');
  assert.strictEqual(C.boardDir(20, 22, 'n', 'up'), 'bad'); assert.strictEqual(C.boardDir(3, 5, 'n', 'down'), 'good'); assert.strictEqual(C.boardDir(3, 5, 'n', null), '');
  const txt = C.boardText('CrossHope summary: November 2026', 'November', 'October', S);
  assert.ok(/- Average daily census: 2\.0 \(October 1\.0, \+1\.0\)/.test(txt), txt);
  assert.ok(/- Attended days charged so far: 0\n/.test(txt));
  assert.ok(!/\bA\b.*BCBS/.test(txt));
});
