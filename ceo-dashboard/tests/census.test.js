// Census and stays rules, made-up data only
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const C = require(path.join(__dirname, '..', '..', 'ceo-dashboard.user.js'));

test('clinic programs, payer types, age groups', () => {
  assert.strictEqual(C.clinicProgram('PHP'), 'PHP'); assert.strictEqual(C.clinicProgram('PHP.'), 'PHP');
  assert.strictEqual(C.clinicProgram('IOP. 1'), 'IOP'); assert.strictEqual(C.clinicProgram('OP'), 'OP');
  assert.strictEqual(C.clinicProgram('OBOT/OP'), 'OBOT/OP'); assert.strictEqual(C.clinicProgram('OBOT'), 'OBOT');
  assert.strictEqual(C.clinicProgram('OBOT/OP - Gaba/Springs'), null); assert.strictEqual(C.clinicProgram(''), null);
  assert.strictEqual(C.payerType('Medicaid Arkansas'), 'Medicaid'); assert.strictEqual(C.payerType('Caresource Arkansas'), 'Medicaid PASSE');
  assert.strictEqual(C.payerType('Arkansas Total Care'), 'Medicaid PASSE'); assert.strictEqual(C.payerType('Medicare AR PART B'), 'Medicare');
  assert.strictEqual(C.payerType('United Healthcare (Medicare Advantage)'), 'Medicare Advantage'); assert.strictEqual(C.payerType('Arkansas BCBS Medicare'), 'Medicare Advantage');
  assert.strictEqual(C.payerType('BCBS Arkansas'), 'Commercial'); assert.strictEqual(C.payerType('Devoted Health'), 'Medicare Advantage'); assert.strictEqual(C.payerType('Private Pay'), 'Private pay');
  assert.strictEqual(C.payerType('SOR4 – UAMS Grant (not insurance)'), 'Grant or scholarship'); assert.strictEqual(C.payerType('Scholarship'), 'Grant or scholarship');
  assert.strictEqual(C.payerType(''), 'No payer set'); assert.strictEqual(C.payerType('Payor Not Set'), 'No payer set');
  assert.strictEqual(C.ageGroup('17'), 'Under 18'); assert.strictEqual(C.ageGroup(25), '18 to 25'); assert.strictEqual(C.ageGroup('65'), '65 and over'); assert.strictEqual(C.ageGroup(''), 'Age not recorded');
});

// Two weeks, Mon Nov 2 to Sun Nov 15 2026. A: PHP every day. B: IOP Nov 2-8. C: OP Nov 9-15.
function days(from, n) { const out = []; const d = C.fromIso(from); for (let i = 0; i < n; i++) { const x = new Date(d); x.setDate(d.getDate() + i); out.push(C.isoD(x)); } return out; }
const cen = [].concat(
  days('2026-11-02', 14).map(date => ({ date, client: 'A', program: 'PHP', payor: 'BCBS Arkansas' })),
  days('2026-11-02', 7).map(date => ({ date, client: 'B', program: 'IOP', payor: 'Medicaid Arkansas' })),
  days('2026-11-09', 7).map(date => ({ date, client: 'C', program: 'OP', payor: 'Caresource Arkansas', referral: 'Jefferson Regional' })));

test('census over dates: average daily census, people, weeks, groups', () => {
  const S = C.censusStats(cen, { from: '2026-11-02', to: '2026-11-15', by: 'program', todayIso: '2026-12-17' });
  assert.strictEqual(S.days, 28); assert.strictEqual(S.nDays, 14); assert.strictEqual(S.adc, 2); assert.strictEqual(S.people, 3);
  assert.deepStrictEqual([S.perWeek.avg, S.perWeek.n, S.perWeek.partial], [2, 2, false]);
  assert.strictEqual(S.perMonth.partial, true); assert.strictEqual(S.perMonth.avg, 3);
  assert.deepStrictEqual(S.rows.map(r => [r.key, r.people, r.days, r.adc]), [['PHP', 1, 14, 1], ['IOP', 1, 7, 0.5], ['OP', 1, 7, 0.5]]);
  const W = C.censusStats(cen, { from: '2026-11-02', to: '2026-11-15', by: 'week', todayIso: '2026-12-17' });
  assert.deepStrictEqual(W.rows.map(r => [r.key, r.people, r.days, r.adc]), [['2026-11-02', 2, 14, 2], ['2026-11-09', 2, 14, 2]]);
  const T = C.censusStats(cen, { from: '2026-11-02', to: '2026-11-15', by: 'ptype', programs: ['PHP', 'OP'], todayIso: '2026-12-17' });
  assert.deepStrictEqual(T.rows.map(r => [r.key, r.days, r.progText]), [['Commercial', 14, 'PHP 1'], ['Medicaid PASSE', 7, 'OP 1']]);
  assert.strictEqual(T.people, 2);
  const R = C.censusStats(cen, { from: '2026-11-02', to: '2026-11-15', by: 'referral', todayIso: '2026-12-17' });
  assert.deepStrictEqual(R.rows.map(r => r.key), ['Not recorded', 'Jefferson Regional']);
  // days after today aren't counted
  const F = C.censusStats(cen, { from: '2026-11-02', to: '2026-11-30', by: 'program', todayIso: '2026-11-08' });
  assert.strictEqual(F.nDays, 7); assert.strictEqual(F.days, 14); assert.strictEqual(F.adc, 2);
  // a week split keeps the part-week inside the dates
  const P = C.censusStats(cen, { from: '2026-11-05', to: '2026-11-11', by: 'week', todayIso: '2026-12-17' });
  assert.deepStrictEqual(P.rows.map(r => [r.label, r.days, r.adc]), [['Nov 5 to 8', 8, 2], ['Nov 9 to 11', 6, 2]]);
  assert.strictEqual(P.perWeek.partial, true);
});

test('census today', () => {
  const now = [{ client: 'A', program: 'PHP', payor: 'BCBS Arkansas', gender: 'Female', age: '34', started: '2026-12-07' }, { client: 'B', program: 'IOP', payor: 'Medicaid Arkansas', gender: 'Male', age: '52', started: '2026-12-15' }, { client: 'C', program: 'OP', payor: '', gender: '', age: '', started: '' }];
  const S = C.censusTodayStats(now, { by: 'age', todayIso: '2026-12-17' });
  assert.strictEqual(S.people, 3); assert.deepStrictEqual(S.rows.map(r => [r.key, r.people]), [['26 to 34', 1], ['45 to 54', 1], ['Age not recorded', 1]]);
  assert.strictEqual(S.daysSoFar, 6); assert.strictEqual(S.daysSoFarN, 2); assert.deepStrictEqual(S.soFarBy.PHP, { avg: 10, n: 1 }); assert.deepStrictEqual(S.soFarBy.OP, { avg: null, n: 0 });
  assert.deepStrictEqual(C.censusTodayStats(now, { by: 'payer', programs: ['PHP', 'OP'] }).rows.map(r => r.key), ['BCBS Arkansas', 'No payer set']);
});

test('length of stay and same-day stays', () => {
  const dcs = [
    { client: '1', program: 'PHP', admitted: '2026-10-01', date: '2026-10-21', type: 'Transfer to Different Level of Care' }, // PHP 20 days, then IOP
    { client: '1', program: 'IOP', admitted: '2026-10-22', date: '2026-11-20', type: 'Discharge Successful' },                // IOP 29 days; whole 50
    { client: '2', program: 'PHP', admitted: '2026-11-02', date: '2026-11-12', type: 'Discharge Against Staff Advice' },       // 10 days
    { client: '3', program: 'IOP. 1', admitted: '2026-11-16', date: '2026-11-16', type: 'Discharge At Staff Request' },        // same day
    { client: '4', program: 'OBOT/OP - Gaba/Springs', admitted: '2026-01-01', date: '2026-11-10', type: 'Discharge Other Than Successful' } // left out
  ];
  const T = C.stayStats(dcs, { from: '2026-11-01', to: '2026-11-30' });
  assert.strictEqual(T.discharges, 3); assert.strictEqual(T.sameDay, 1); assert.strictEqual(T.counted, 2);
  assert.strictEqual(T.avg, 19.5); assert.strictEqual(T.byProgram.IOP.avg, 29); assert.strictEqual(T.byProgram.IOP.n, 2); assert.strictEqual(T.byProgram.PHP.avg, 10);
  assert.deepStrictEqual(C.stayAvgFor(T, ['PHP', 'IOP']), { avg: 19.5, n: 2 }); assert.deepStrictEqual(C.stayAvgFor(T, ['OP']), { avg: null, n: 0 });
  assert.deepStrictEqual(T.types, { 'Successful': 1, 'Against Staff Advice': 1, 'At Staff Request': 1 });
  const O = C.stayStats(dcs, { from: '2026-10-01', to: '2026-10-31', programs: ['PHP'] });
  assert.deepStrictEqual([O.discharges, O.avg, O.types['Moved to another level of care']], [1, 20, 1]);
});

test('copy programs count with PHP and IOP, and the id lists agree (0.8.1)', () => {
  assert.strictEqual(C.dayProgram('PHP'), 'PHP'); assert.strictEqual(C.dayProgram('PHP.'), 'PHP');
  assert.strictEqual(C.dayProgram('IOP'), 'IOP'); assert.strictEqual(C.dayProgram('IOP. 1'), 'IOP'); assert.strictEqual(C.dayProgram(' iop.  1 '), 'IOP');
  assert.strictEqual(C.dayProgram('IOP Step Down'), null); assert.strictEqual(C.dayProgram('OP'), null); assert.strictEqual(C.dayProgram('OBOT/OP - Gaba/Springs'), null); assert.strictEqual(C.dayProgram(''), null);
  ['219', '233', '20', '230'].forEach(id => assert.ok(C.GROUP_PROGRAM_IDS.some(x => x[1] === id) && C.CLINIC_PGM_IDS.includes(id), id));
  C.GROUP_PROGRAM_IDS.forEach(([p]) => assert.ok(p === 'PHP' || p === 'IOP'));
});
