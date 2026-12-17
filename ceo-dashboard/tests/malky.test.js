// Checked against Malky's sheet (0.6.0). Made-up names and payers only.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const C = require(path.join(__dirname, '..', '..', 'ceo-dashboard.user.js'));

test('names: her spellings match LightningStep, and only when one name clearly fits', () => {
  // invented names only
  const ours = ['Ty\'Rese Bellweather', 'Rodrick Quintrell', 'Ana-Lise Corvanne', 'Holt Emberly', 'Kristofer Farrowby', 'Braiden Pellucid', 'Mirah Vantongeren', 'Brisa Talmadge', 'Gwendolyn Reinholdt', 'Darnell Oxendine', 'Shaquana Rowbotham', 'Desmond Rowbotham'];
  const theirs = ['tyrese bellweather', 'roderick quintrell', 'ana lise corvanne', 'emberly holt', 'Kristopher farrowby', 'brayden pellucid', 'mira vantongeren', 'talmadge brisa', 'gwendolyn reinhold', 'darnelle oxendine', 'shaquana rowbottom', 'Oxendine Darnell', 'rod quintrell', 'Pat Unknownperson'];
  const m = C.malkyNameMap(theirs, ours);
  const want = { 'tyrese bellweather': 'tyrese bellweather', 'roderick quintrell': 'rodrick quintrell', 'ana lise corvanne': 'analise corvanne', 'emberly holt': 'holt emberly', 'Kristopher farrowby': 'kristofer farrowby', 'brayden pellucid': 'braiden pellucid', 'mira vantongeren': 'mirah vantongeren', 'talmadge brisa': 'brisa talmadge', 'gwendolyn reinhold': 'gwendolyn reinholdt', 'darnelle oxendine': 'darnell oxendine', 'shaquana rowbottom': 'shaquana rowbotham', 'Oxendine Darnell': 'darnell oxendine', 'rod quintrell': 'rodrick quintrell', 'Pat Unknownperson': null };
  for (const [k, v] of Object.entries(want)) assert.strictEqual(m.get(k), v, k);
  // two people with the same last name and similar first names: no guess
  assert.strictEqual(C.malkyNameMap(['cor ashgrove'], ['Corwin Ashgrove', 'Corbin Ashgrove']).get('cor ashgrove'), null);
  // a single name isn't matched
  assert.strictEqual(C.malkyNameMap(['bellweather'], ['Ty\'Rese Bellweather']).get('bellweather'), null);
});

test('payer families', () => {
  assert.strictEqual(C.payerFamily('Ambetter of Arkansas'), 'Ambetter');
  assert.strictEqual(C.payerFamily('ambetter of alabama'), 'Ambetter');
  assert.strictEqual(C.payerFamily('BCBS Arkansas'), 'BCBS');
  assert.strictEqual(C.payerFamily('Anthem Blue Cross Blue Shield'), 'BCBS');
  assert.strictEqual(C.payerFamily('AR Total care'), 'Arkansas Total Care');
  assert.strictEqual(C.payerFamily('ar total care passe'), 'Arkansas Total Care');
  assert.strictEqual(C.payerFamily('Caresource Arkansas'), 'CareSource');
  assert.strictEqual(C.payerFamily('passe'), 'PASSE');
  assert.strictEqual(C.payerFamily('Medicaid Arkansas'), 'Medicaid');
  assert.strictEqual(C.payerFamily('Aetna medicare'), 'Aetna');
  assert.strictEqual(C.payerFamily('Devoted Health'), null);
});

test('days: verified, not on her sheet, not entered yet, program differs, and her extra lines', () => {
  const A = (date, name, program, payor) => ({ date, name, program, payor, mrn: '', charged: true });
  const att = [
    A('2026-12-01', 'Avery Abbott', 'PHP', 'Ambetter of Arkansas'),   // on her sheet
    A('2026-12-02', 'Avery Abbott', 'PHP', 'Ambetter of Arkansas'),   // missing from her sheet
    A('2026-12-01', 'Jordan Barrow', 'IOP', 'Medicaid Arkansas'),     // her line says PHP or IOP: verified
    A('2026-12-02', 'Morgan Calloway', 'PHP', 'Medicaid Arkansas'),   // her line says IOP: program differs; payer differs too
    A('2026-12-03', 'Riley Dunmore', 'IOP', 'BCBS Arkansas'),         // after her last entered date
    A('2026-11-30', 'Riley Dunmore', 'IOP', 'BCBS Arkansas')          // outside the period
  ];
  const cen = [{ date: '2026-12-02', name: 'Casey Ellison', program: 'PHP', payor: 'BCBS Arkansas' }, { date: '2026-12-01', name: 'Riley Dunmore', program: 'IOP', payor: 'BCBS Arkansas' }];
  const M = { enteredThrough: '2026-12-02', rows: [
    { d: '2026-12-01', n: 'avery abbott', p: 'PHP', i: 'Ambetter', u: false },
    { d: '2026-12-01', n: 'jordan barow', p: 'PHP or IOP', i: 'medicaid', u: false },
    { d: '2026-12-02', n: 'morgan calloway', p: 'IOP', i: 'AR Total care', u: false },
    { d: '2026-12-02', n: 'casey ellison', p: 'PHP', i: 'bcbs', u: false },        // on the census, not marked attended
    { d: '2026-12-01', n: 'riley dunmore', p: 'IOP', i: 'bcbs', u: false },        // on the census, not marked attended
    { d: '2026-12-02', n: 'drew nobodyknows', p: 'PHP', i: 'bcbs', u: false },    // name not in LightningStep
    { d: '2026-12-01', n: 'avery abbott', p: 'PHP', i: 'Ambetter', u: true },      // unclear date: not counted
    { d: '2026-11-30', n: 'riley dunmore', p: 'IOP', i: 'bcbs', u: false }         // outside the period
  ], other: [{ d: '2026-12-02', n: 'avery abbot', c: '90837' }, { d: '2026-12-02', n: 'avery abbott', c: '90837' }, { d: '2026-12-02', n: 'jordan barrow', c: '99214' }] };
  const K = C.malkyCheck(att, cen, M, '2026-12-01', '2026-12-31');
  const st = Object.fromEntries(K.days.map(d => [d.date + ' ' + d.name, d.state]));
  assert.deepStrictEqual(st, { '2026-12-01 Avery Abbott': 'verified', '2026-12-02 Avery Abbott': 'missing', '2026-12-01 Jordan Barrow': 'verified', '2026-12-02 Morgan Calloway': 'program', '2026-12-03 Riley Dunmore': 'later' });
  assert.deepStrictEqual(K.n, { attended: 5, verified: 2, missing: 1, later: 1, program: 1, extra: 2, people: 4, peopleChecked: 3, peopleVerified: 1 });
  assert.deepStrictEqual(K.extra.map(x => [x.date, x.name, x.why]), [['2026-12-01', 'Riley Dunmore', 'On the census that day, not marked attended'], ['2026-12-02', 'Casey Ellison', 'On the census that day, not marked attended']]);
  assert.deepStrictEqual(K.notMatched, [{ name: 'drew nobodyknows', lines: 1 }]);
  assert.strictEqual(K.unclear, 1);
  assert.deepStrictEqual(K.payerDiff.map(x => [x.name, x.theirs, x.days]), [['Morgan Calloway', 'AR Total care', 1]]);
  assert.deepStrictEqual(K.byPerson.get('avery abbott'), { verified: 1, checked: 2 });
  // what she logged instead that day (once, however she spelled the name)
  assert.deepStrictEqual(K.days.find(d => d.state === 'missing').otherCodes, ['90837']);
  // nothing entered yet: every day waits, none is missing
  const K0 = C.malkyCheck(att, cen, { enteredThrough: null, rows: [] }, '2026-12-01', '2026-12-31');
  assert.strictEqual(K0.n.later, 5); assert.strictEqual(K0.n.missing, 0);
  // a bare PASSE on her sheet agrees with either PASSE plan
  const K2 = C.malkyCheck([A('2026-12-01', 'Avery Abbott', 'PHP', 'Caresource Arkansas')], [], { enteredThrough: '2026-12-01', rows: [{ d: '2026-12-01', n: 'avery abbott', p: 'PHP', i: 'passe', u: false }] }, '2026-12-01', '2026-12-01');
  assert.strictEqual(K2.payerDiff.length, 0); assert.strictEqual(K2.n.verified, 1);
});
