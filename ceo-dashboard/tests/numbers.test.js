// node --test ceo-dashboard/tests/   (made-up data only)
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const C = require(path.join(__dirname, '..', '..', 'ceo-dashboard.user.js'));

const att = [
  { date: '2026-12-01', mrn: 'A', name: 'Ann One', program: 'PHP', payor: 'BCBS Arkansas', charged: true },
  { date: '2026-12-01', mrn: 'B', name: 'Bo Two', program: 'IOP', payor: 'Medicaid Arkansas', charged: false },
  { date: '2026-12-02', mrn: 'A', name: 'Ann One', program: 'PHP', payor: 'BCBS Arkansas', charged: true },
  { date: '2026-12-08', mrn: 'C', name: 'Cy Three', program: 'PHP', payor: '', charged: false }
];
const cen = [];
['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06', '2026-12-07', '2026-12-08'].forEach(d => {
  cen.push({ date: d, mrn: 'A', name: 'Ann One', program: 'PHP', payor: 'BCBS Arkansas' });
  cen.push({ date: d, mrn: 'B', name: 'Bo Two', program: 'IOP', payor: 'Medicaid Arkansas' });
});
cen.push({ date: '2026-12-08', mrn: 'C', name: 'Cy Three', program: 'PHP', payor: 'Payor Not Set' });

test('periods', () => {
  const mon = new Date(2026, 11, 14), wed = new Date(2026, 11, 16);
  assert.deepStrictEqual([C.periodRange('yesterday', mon).from, C.periodRange('yesterday', mon).to], ['2026-12-11', '2026-12-11']); // Monday -> Friday
  assert.strictEqual(C.periodRange('yesterday', wed).from, '2026-12-15');
  assert.deepStrictEqual([C.periodRange('week', wed).from, C.periodRange('week', wed).to], ['2026-12-14', '2026-12-16']);
  assert.deepStrictEqual([C.periodRange('month', wed).from, C.periodRange('month', wed).to], ['2026-12-01', '2026-12-16']);
  assert.deepStrictEqual([C.periodRange('last', wed).from, C.periodRange('last', wed).to], ['2026-11-01', '2026-11-30']);
  assert.deepStrictEqual([C.periodRange('last', new Date(2027, 0, 5)).from, C.periodRange('last', new Date(2027, 0, 5)).to], ['2026-12-01', '2026-12-31']);
});
test('month pieces and weekdays', () => {
  assert.deepStrictEqual(C.monthPieces('2026-11-15', '2027-01-03'), [['2026-11-15', '2026-11-30'], ['2026-12-01', '2026-12-31'], ['2027-01-01', '2027-01-03']]);
  assert.deepStrictEqual(C.weekdaysBetween('2026-12-04', '2026-12-08'), ['2026-12-04', '2026-12-07', '2026-12-08']);
});
test('summary: attended, people, charged, unmarked weekdays, showed-up rate', () => {
  const S = C.summarize(att, cen, '2026-12-01', '2026-12-08', '2026-12-09');
  assert.strictEqual(S.attended, 4); assert.strictEqual(S.people, 3); assert.strictEqual(S.charged, 2); assert.strictEqual(S.noCharge, 2);
  assert.strictEqual(S.census, 17);
  assert.deepStrictEqual(S.unmarked, ['2026-12-03', '2026-12-04', '2026-12-07']); // weekdays with census and no marks
  assert.strictEqual(S.rateBase, 2 + 2 + 3); // census rows on the marked days (12/1, 12/2, 12/8)
  assert.deepStrictEqual(S.byProgram.map(r => [r.key, r.att]), [['PHP', 3], ['IOP', 1]]);
  assert.deepStrictEqual(S.byPayer.map(r => r.key).sort(), ['BCBS Arkansas', 'Medicaid Arkansas', 'No payer set']);
});
test('today is not flagged as unmarked', () => {
  const S = C.summarize(att, cen, '2026-12-01', '2026-12-08', '2026-12-08');
  assert.ok(!S.unmarked.includes('2026-12-08'));
});
test('report splits', () => {
  const o = { from: '2026-12-01', to: '2026-12-08', programs: ['PHP', 'IOP'] };
  const w = C.buildReport(att, cen, Object.assign({ by: 'week' }, o));
  assert.deepStrictEqual(w.rows.map(r => [r.key, r.att, r.cen]), [['2026-11-30', 3, 12], ['2026-12-07', 1, 5]]);
  assert.strictEqual(w.rows[0].label, 'Dec 1 to 6'); // clipped to the From date
  const p = C.buildReport(att, cen, Object.assign({ by: 'person' }, o));
  assert.deepStrictEqual(p.rows.map(r => [r.label, r.att]), [['Ann One', 2], ['Bo Two', 1], ['Cy Three', 1]]);
  const php = C.buildReport(att, cen, Object.assign({ by: 'program' }, o, { programs: ['PHP'] }));
  assert.strictEqual(php.total.att, 3); assert.strictEqual(php.total.ppl, 2);
  assert.strictEqual(C.buildReport(att, cen, Object.assign({ by: 'month' }, o)).rows[0].label, 'December 2026');
});
test('names, test patients, payer labels', () => {
  assert.strictEqual(C.fullName('Smith, Jane A'), 'Jane A Smith');
  assert.strictEqual(C.fullName('<a href="/client/index/1">Smith, Jane </a>'), 'Jane Smith');
  ['Demo Wizardtest', 'Demo Apitest', 'Test Lady', 'Testmedicaid Donotbill', 'Demo Tamaracheck'].forEach(n => assert.ok(C.isTestName(n), n));
  ['Jane Smith', 'Celeste Testa', 'Demond Jones'].forEach(n => assert.ok(!C.isTestName(n), n));
  assert.strictEqual(C.payerLabel('Payor Not Set'), 'No payer set'); assert.strictEqual(C.payerLabel(''), 'No payer set');
});
test('check-in board', () => {
  const B = C.checkInBoard([{ name: 'One, Ann', program: 'PHP' }, { name: 'Two, Bo', program: 'IOP' }, { name: 'Two, Bo', program: 'IOP' }], [{ name: 'One, Ann', program: 'PHP' }]);
  assert.deepStrictEqual(B.PHP, { marked: ['Ann One'], open: [] }); assert.deepStrictEqual(B.IOP, { marked: [], open: ['Bo Two'] });
});
test('dates from LightningStep', () => {
  assert.strictEqual(C.toIso('11/02/2026'), '2026-11-02'); assert.strictEqual(C.toIso('12/01/2026 09:00 AM'), '2026-12-01'); assert.strictEqual(C.toIso('2026-12-03'), '2026-12-03'); assert.strictEqual(C.toIso(''), '');
});
test('excel file is a valid zip with the sheet', () => {
  const bytes = C.xlsxBytes('Test', [['Payer', 'Days'], ['A & B <x>', 3]], 'Title');
  assert.strictEqual(bytes[0], 0x50); assert.strictEqual(bytes[1], 0x4b);
  const txt = Buffer.from(bytes).toString('utf8');
  assert.ok(txt.includes('xl/worksheets/sheet1.xml')); assert.ok(txt.includes('A &amp; B &lt;x&gt;')); assert.ok(txt.includes('<v>3</v>'));
  assert.strictEqual(C.crc32(Buffer.from('hello')), 0x3610a686);
  assert.strictEqual(C.csvText([['a', 'b,c'], ['"q"', 1]]), '﻿a,"b,c"\r\n"""q""",1\r\n');
});
test('clinic holidays and closed days', () => {
  assert.strictEqual(C.holidayName('2026-11-26'), 'Thanksgiving'); assert.strictEqual(C.holidayName('2026-11-27'), 'Day after Thanksgiving');
  assert.strictEqual(C.holidayName('2026-12-24'), 'Christmas Eve'); assert.strictEqual(C.holidayName('2026-12-25'), 'Christmas');
  assert.strictEqual(C.holidayName('2026-05-25'), 'Memorial Day'); assert.strictEqual(C.holidayName('2026-09-07'), 'Labor Day');
  assert.strictEqual(C.holidayName('2026-07-03'), 'July 4 (observed)'); assert.strictEqual(C.holidayName('2026-07-04'), ''); // Saturday, kept Friday
  assert.strictEqual(C.holidayName('2027-01-01'), 'New Year’s Day');
  assert.strictEqual(C.holidayName('2021-12-31'), 'New Year’s Day (observed)'); // Jan 1 2022 was a Saturday
  assert.strictEqual(C.holidayName('2022-12-26'), 'Christmas (observed)'); assert.strictEqual(C.holidayName('2022-12-23'), ''); // Christmas Eve on a Saturday doesn't move
  assert.strictEqual(C.holidayName('2021-12-24'), 'Christmas (observed)'); assert.strictEqual(C.holidayName('2021-12-23'), 'Christmas Eve (observed)'); // Christmas on a Saturday (Mendy, 17 Dec)
  assert.strictEqual(C.holidayName('2027-12-23'), 'Christmas Eve (observed)'); assert.strictEqual(C.holidayName('2027-12-24'), 'Christmas (observed)');
  assert.strictEqual(C.holidayName('2026-11-25'), ''); assert.strictEqual(C.holidayName('2026-11-17'), '');
  // November 2026: nobody marked Nov 17, 25, 26, 27; census every weekday
  const cen = [], att = [];
  C.weekdaysBetween('2026-11-16', '2026-11-30').forEach(d => { cen.push({ date: d, mrn: 'A', name: 'Ann One', program: 'PHP', payor: 'X' }); if (!['2026-11-17', '2026-11-25', '2026-11-26', '2026-11-27'].includes(d)) att.push({ date: d, mrn: 'A', name: 'Ann One', program: 'PHP', payor: 'X', charged: true }); });
  const S = C.summarize(att, cen, '2026-11-16', '2026-11-30', '2026-12-16');
  assert.deepStrictEqual(S.unmarked, ['2026-11-17', '2026-11-25']); assert.deepStrictEqual(S.closed, ['2026-11-26', '2026-11-27']);
  assert.strictEqual(C.closedLine(S.closed), 'Nov 26 (Thanksgiving), Nov 27 (Day after Thanksgiving)');
  // a holiday with someone marked counts as open
  const S2 = C.summarize(att.concat([{ date: '2026-11-27', mrn: 'A', name: 'Ann One', program: 'PHP', payor: 'X', charged: true }]), cen, '2026-11-16', '2026-11-30', '2026-12-16');
  assert.deepStrictEqual(S2.closed, ['2026-11-26']);
  // today on a holiday is not "today open"
  assert.strictEqual(C.summarize([], cen.concat([{ date: '2026-11-26', mrn: 'B', name: 'Bo', program: 'IOP', payor: 'X' }]), '2026-11-16', '2026-11-30', '2026-11-26').todayOpen, false);
  // report day split labels a closed day
  const R = C.buildReport(att, cen, { from: '2026-11-23', to: '2026-11-27', by: 'day' });
  assert.deepStrictEqual(R.rows.map(r => r.label), ['Mon Nov 23', 'Tue Nov 24', 'Wed Nov 25', 'Thu Nov 26 · Closed, Thanksgiving', 'Fri Nov 27 · Closed, Day after Thanksgiving']);
});
test('attendance rate leaves today out until it is over (0.3.1 review)', () => {
  const cen = [], att = [];
  ['2026-12-15', '2026-12-16'].forEach(d => ['A', 'B', 'C', 'D'].forEach(p => cen.push({ date: d, mrn: p, name: p + ' Person', program: 'PHP', payor: 'X' })));
  ['A', 'B', 'C'].forEach(p => att.push({ date: '2026-12-15', mrn: p, name: p + ' Person', program: 'PHP', payor: 'X', charged: false }));
  att.push({ date: '2026-12-16', mrn: 'A', name: 'A Person', program: 'PHP', payor: 'X', charged: false }); // 1 of 4 marked so far today
  const S = C.summarize(att, cen, '2026-12-15', '2026-12-16', '2026-12-16');
  assert.deepStrictEqual([S.attended, S.rateAtt, S.rateBase, S.rate], [4, 3, 4, 0.75]);
  assert.strictEqual(S.byProgram[0].rate, 0.75);
  const R = C.buildReport(att, cen, { from: '2026-12-15', to: '2026-12-16', by: 'program', todayIso: '2026-12-16' });
  assert.deepStrictEqual([R.total.att, R.total.rate], [4, 0.75]);
  // the next day, the 16th counts
  assert.strictEqual(C.summarize(att, cen, '2026-12-15', '2026-12-16', '2026-12-17').rate, 0.5);
});
