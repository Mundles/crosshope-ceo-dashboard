// The day's group check (0.7.0). Made-up names only.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const C = require(path.join(__dirname, '..', '..', 'ceo-dashboard.user.js'));

// The Attendance page lists ("Last, First") and the server's group rows ("First Last").
const enrolled = [
  { name: 'Pinecrest, Olive', program: 'PHP' }, { name: 'Hollowell, Rex', program: 'PHP' }, { name: 'Quarry, Mabel J', program: 'PHP' },
  { name: 'Sparrowhill, Ned', program: 'PHP' }, { name: 'Brookline, Ida', program: 'IOP' }, { name: 'Lantern, Pia', program: 'IOP' },
  { name: 'Ferncastle, Hugo', program: 'IOP' }, { name: 'Ashgrove, Tilly', program: 'IOP' }, { name: 'Wicklow, Bram', program: 'PHP' }
];
const attended = [
  { name: 'Pinecrest, Olive', program: 'PHP' }, { name: 'Lantern, Pia', program: 'IOP' }, { name: 'Wicklow, Bram', program: 'PHP' }, { name: 'Ferncastle, Hugo', program: 'IOP' }
];
const check = { sessions: { PHP: 1, IOP: 1 }, rows: [
  { program: 'PHP', name: 'Olive Pinecrest', mark: 'present', note: 'signed' },
  { program: 'PHP', name: 'Rex Hollowell', mark: 'excused', note: 'signed', reason: 'Hospital' },
  { program: 'PHP', name: 'Mabel Quarry', mark: 'unexcused', note: 'unsigned', reason: 'Left early', otherList: false },
  { program: 'PHP', name: 'Bram Wicklow', mark: 'none', note: 'none' },
  { program: 'IOP', name: 'Ida Brookline', mark: 'excused', note: 'none' },
  { program: 'IOP', name: 'Pia Lantern', mark: 'present', note: 'unsigned' },
  { program: 'IOP', name: 'Hugo Ferncastle', mark: 'excused', note: 'signed', reason: 'Work' },
  { program: 'IOP', name: 'Tilly Ashgrove', mark: 'excused', note: 'signed', reason: 'No call, no show', otherList: true }
] };
const dcs = [{ name: 'Sparrowhill, Ned', date: '2026-12-16', type: 'Discharge Against Staff Advice' }, { name: 'Somebody, Else', date: '2026-12-16', type: 'x' }];

test('finished day: present, absent with reasons, discharged and notes', () => {
  const G = C.groupCheckBoard(enrolled, attended, check, dcs, { day: '2026-12-15', finished: true });
  assert.deepStrictEqual(G.PHP.present.map(x => x.name), ['Bram Wicklow', 'Olive Pinecrest']);
  const bram = G.PHP.present.find(x => x.name === 'Bram Wicklow');
  assert.strictEqual(bram.note, 'none'); assert.strictEqual(bram.noteOpen, true); // attended at check-in, no group note
  assert.strictEqual(G.PHP.present.find(x => x.name === 'Olive Pinecrest').noteOpen, false);
  const rex = G.PHP.absent.find(x => x.name === 'Rex Hollowell');
  assert.strictEqual(rex.kindWord, 'Excused'); assert.strictEqual(rex.reason, 'Hospital'); assert.strictEqual(rex.noReason, false);
  const mabel = G.PHP.absent.find(x => x.name === 'Mabel J Quarry');
  assert.ok(mabel, 'middle initial ignored when joining'); assert.strictEqual(mabel.kindWord, 'Not excused');
  assert.deepStrictEqual(G.PHP.discharged, [{ name: 'Ned Sparrowhill', date: '2026-12-16', type: 'Discharge Against Staff Advice' }]);
  assert.deepStrictEqual(G.PHP.notMarked, []);
  const ida = G.IOP.absent.find(x => x.name === 'Ida Brookline');
  assert.strictEqual(ida.reason, 'No note yet'); assert.strictEqual(ida.noReason, true);
  const hugo = G.IOP.present.find(x => x.name === 'Hugo Ferncastle');
  assert.strictEqual(hugo.groupSaysAbsent, true, 'marked attended, but the group says absent');
  assert.strictEqual(G.IOP.absent.find(x => x.name === 'Tilly Ashgrove').otherList, true);
  assert.strictEqual(G.n.noReason, 1); assert.strictEqual(G.n.notesOpen, 3); assert.strictEqual(G.n.groupSaysAbsent, 1); assert.strictEqual(G.n.notMarked, 0);
  assert.strictEqual(G.upToDate, false);
  const todo = C.groupCheckTodo(G).map(t => t.text + ' | ' + t.who);
  assert.deepStrictEqual(todo, ['1 absence with no reason | Christy or Tamara', '1 person marked attended but absent in group | Christy', '3 group notes not written or signed yet | Connie']);
  assert.strictEqual(hugo.noteOpen, false, 'absent in group is Christy\'s, not a note for Connie');
  assert.strictEqual(mabel.noteOpen, true, 'an unsigned absence note counts too');
});

test('today: notes are not judged yet; nobody marked shows as not marked', () => {
  const G = C.groupCheckBoard(enrolled, [], { sessions: { PHP: 1, IOP: 1 }, rows: [] }, [], { day: '2026-12-17', finished: false });
  assert.strictEqual(G.n.notMarked, enrolled.length);
  assert.strictEqual(G.n.notesOpen, 0);
  assert.strictEqual(G.upToDate, false);
  assert.deepStrictEqual(C.groupCheckTodo(G).map(t => t.who), ['Tamara (Morning check)']);
});

test('up to date: everyone marked, every absence has a reason, every note signed', () => {
  const e = [{ name: 'Pinecrest, Olive', program: 'PHP' }, { name: 'Hollowell, Rex', program: 'PHP' }];
  const a = [{ name: 'Pinecrest, Olive', program: 'PHP' }];
  const k = { sessions: { PHP: 1, IOP: 1 }, rows: [{ program: 'PHP', name: 'Olive Pinecrest', mark: 'present', note: 'signed' }, { program: 'PHP', name: 'Rex Hollowell', mark: 'unexcused', note: 'signed', reason: 'Other (typed in)' }] };
  const G = C.groupCheckBoard(e, a, k, [], { day: '2026-12-15', finished: true });
  assert.strictEqual(G.upToDate, true);
  k.rows[1].note = 'unsigned';
  const G2 = C.groupCheckBoard(e, a, k, [], { day: '2026-12-15', finished: true });
  assert.strictEqual(G2.upToDate, false, 'an unsigned absence note keeps the day open');
  assert.deepStrictEqual(C.groupCheckTodo(G2).map(t => t.who), ['Connie']);
  assert.deepStrictEqual(C.groupCheckTodo(G), []);
});

test('a discharge before the day does not explain a missing mark; the same name in another program is kept apart', () => {
  const e = [{ name: 'Sparrowhill, Ned', program: 'PHP' }, { name: 'Pinecrest, Olive', program: 'IOP' }];
  const k = { sessions: { PHP: 1, IOP: 1 }, rows: [{ program: 'PHP', name: 'Olive Pinecrest', mark: 'excused', note: 'signed', reason: 'Work' }] };
  const G = C.groupCheckBoard(e, [], k, [{ name: 'Ned Sparrowhill', date: '2026-12-10', type: 'x' }], { day: '2026-12-15', finished: true });
  assert.deepStrictEqual(G.PHP.notMarked.map(x => x.name), ['Ned Sparrowhill']);
  assert.deepStrictEqual(G.IOP.notMarked.map(x => x.name), ['Olive Pinecrest'], 'a PHP absence does not count for IOP');
});

test('a discharge weeks later does not explain an older day', () => {
  const e = [{ name: 'Sparrowhill, Ned', program: 'PHP' }];
  const G = C.groupCheckBoard(e, [], { sessions: { PHP: 1, IOP: 0 }, rows: [] }, [{ name: 'Ned Sparrowhill', date: '2026-12-16', type: 'x' }], { day: '2026-12-01', finished: true });
  assert.deepStrictEqual(G.PHP.notMarked.map(x => x.name), ['Ned Sparrowhill']);
  const G2 = C.groupCheckBoard(e, [], { sessions: { PHP: 1, IOP: 0 }, rows: [] }, [{ name: 'Ned Sparrowhill', date: '2026-12-14', type: 'x' }], { day: '2026-12-11', finished: true });
  assert.strictEqual(G2.PHP.discharged.length, 1, 'Friday the 11th is explained by a discharge on Monday the 14th');
});

test('two people with one name are never merged', () => {
  const e = [{ name: 'Pinecrest, Olive', program: 'PHP' }, { name: 'Pinecrest, Olive Mae', program: 'PHP' }, { name: 'Lantern, Pia', program: 'PHP' }];
  const G = C.groupCheckBoard(e, [], { sessions: { PHP: 1, IOP: 0 }, rows: [{ program: 'PHP', name: 'Olive Pinecrest', mark: 'excused', note: 'signed', reason: 'Work' }] }, [], { day: '2026-12-15', finished: true });
  assert.deepStrictEqual(G.PHP.sameName.map(x => x.name), ['Olive Pinecrest']);
  assert.strictEqual(G.PHP.absent.length, 0);
  assert.strictEqual(G.upToDate, false);
  const G2 = C.groupCheckBoard([{ name: 'Lantern, Pia', program: 'PHP' }], [], { sessions: { PHP: 1, IOP: 0 }, rows: [{ program: 'PHP', name: 'Pia Lantern', mark: 'excused', note: 'signed', reason: 'Work', sameName: true }] }, [], { day: '2026-12-15', finished: true });
  assert.deepStrictEqual(G2.PHP.sameName.map(x => x.name), ['Pia Lantern'], 'the server saw two people with this name');
});

test('in the group but on neither list; unread notes; duplicate sessions prefer the signed note', () => {
  const e = [{ name: 'Lantern, Pia', program: 'IOP' }];
  const a = [{ name: 'Ferncastle, Hugo', program: 'IOP' }];
  const k = { sessions: { PHP: 0, IOP: 2 }, rows: [
    { program: 'IOP', name: 'Pia Lantern', mark: 'excused', note: 'unread' },
    { program: 'IOP', name: 'Hugo Ferncastle', mark: 'present', note: 'unsigned' }, { program: 'IOP', name: 'Hugo Ferncastle', mark: 'present', note: 'signed' },
    { program: 'IOP', name: 'Tilly Ashgrove', mark: 'present', note: 'signed' }, { program: 'IOP', name: 'Bram Wicklow', mark: 'excused', note: 'signed', reason: 'Work' }] };
  const G = C.groupCheckBoard(e, a, k, [], { day: '2026-12-15', finished: true });
  assert.deepStrictEqual(G.IOP.notOnList.map(x => x.name + ' ' + x.mark), ['Bram Wicklow excused', 'Tilly Ashgrove present']);
  assert.strictEqual(G.n.presentNotOnList, 1);
  assert.strictEqual(G.IOP.present[0].note, 'signed');
  const pia = G.IOP.absent[0];
  assert.strictEqual(pia.unread, true); assert.strictEqual(pia.noReason, false);
  assert.deepStrictEqual(C.groupCheckTodo(G).map(t => t.who), ['check in LightningStep', 'press Refresh']);
});

test('today, as the server sees it: present notes are not judged', () => {
  const G = C.groupCheckBoard([], [{ name: 'Lantern, Pia', program: 'IOP' }], { finished: false, sessions: { PHP: 0, IOP: 1 }, rows: [{ program: 'IOP', name: 'Pia Lantern', mark: 'present', note: 'not read' }] }, [], { day: '2026-12-17', finished: false });
  assert.strictEqual(G.n.notesOpen, 0); assert.strictEqual(G.n.unread, 0);
});
