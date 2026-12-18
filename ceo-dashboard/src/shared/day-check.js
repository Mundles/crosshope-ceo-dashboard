
// ---------- the day's group check (0.7.0, web app) ----------
// Abigail's ask (voice notes, 16 Dec 2026): each morning, see who was absent and why, who was discharged, and whose
// notes are outstanding, once Christy (the reason when she marks someone absent) and Tamara (Morning check) have done
// their part. Present comes from the Attendance page lists, as on the rest of the page (checkInBoard). Absences, their
// reasons and the notes come from the day's PHP and IOP group sessions (the web app's /api/daycheck, which never sends a
// note's words). Discharges come from LightningStep's discharge list. People are joined by first and last name.
// Checked live 17 Dec 2026: everyone marked absent in group is on that day's "enrolled" list, as the join expects.
const flKey = s => { const w = fullName(s).toLowerCase().replace(/[^a-z\s]/g, ' ').trim().split(/\s+/).filter(Boolean); return w.length ? w[0] + '|' + w[w.length - 1] : ''; };
const NO_REASON = ['Not given', 'No note yet'];
const KIND_WORD = { excused: 'Excused', unexcused: 'Not excused' };
const MARK_WORD = { present: 'present in group', excused: 'absent, excused', unexcused: 'absent, not excused', none: 'not marked in group' };
// The next program day after a date (weekdays; a discharge entered the next morning still explains a missing mark).
function nextWeekdayIso(iso) { const d = fromIso(iso); do d.setDate(d.getDate() + 1); while (!isWeekday(d)); return isoD(d); }

// enrolled, attended: the day's Attendance page lists ({ name, program }). check: the /api/daycheck answer.
// dcs: discharges ({ name, date, type }). opts: { day, finished } (finished: the server's, by Central time).
function groupCheckBoard(enrolled, attended, check, dcs, opts) {
  opts = opts || {};
  const finished = !!opts.finished, day = opts.day || '', lastDc = day ? nextWeekdayIso(day) : '';
  const roster = { PHP: new Map(), IOP: new Map() }; let unreadNames = 0;
  ((check && check.rows) || []).forEach(r => { const m = roster[r.program]; if (!m) return; const k = flKey(r.name); if (!k) { unreadNames++; return; } m.set(k, (m.get(k) || []).concat([r])); });
  // A discharge dated that day or the next program day explains why nobody marked them. An older day isn't explained
  // by a discharge weeks later.
  const dcBy = new Map();
  (dcs || []).forEach(d => { const k = flKey(d.name); if (k && d.date && d.date >= day && d.date <= lastDc && (!dcBy.has(k) || d.date < dcBy.get(k).date)) dcBy.set(k, d); });
  const attKeys = new Set(attended.map(r => r.program + '|' + flKey(r.name)));
  const listCount = new Map(); enrolled.concat(attended).forEach(r => { const k = r.program + '|' + flKey(r.name) + '|' + fullName(r.name).toLowerCase(); listCount.set(k, 1); });
  const keyNames = new Map(); [...listCount.keys()].forEach(k => { const pk = k.split('|').slice(0, 3).join('|'); keyNames.set(pk, (keyNames.get(pk) || 0) + 1); });
  const out = {};
  ['PHP', 'IOP'].forEach(p => { out[p] = { present: [], absent: [], notMarked: [], discharged: [], sameName: [], notOnList: [], sessions: check && check.sessions ? check.sessions[p] || 0 : 0 }; });
  const seen = new Set();
  enrolled.concat(attended).forEach(r => {
    const P = out[r.program], k = flKey(r.name); if (!P || !k || seen.has(r.program + '|' + k)) return; seen.add(r.program + '|' + k);
    const name = fullName(r.name), rows = roster[r.program].get(k) || [];
    // Two people with the same first and last name: never guess which mark is whose.
    if ((keyNames.get(r.program + '|' + k) || 0) > 1 || rows.some(x => x.sameName)) { P.sameName.push({ name }); return; }
    const absentRow = rows.find(x => x.mark === 'excused' || x.mark === 'unexcused');
    const presents = rows.filter(x => x.mark === 'present');
    if (attKeys.has(r.program + '|' + k)) {
      // Marked attended. With two sessions that day, any unsigned or unreadable present note counts (the day is also
      // flagged for its second session). No present row: marked absent in group (Christy), in the group but not marked
      // there (Christy marks present, which starts the note), or not in the group session at all (check LightningStep).
      const notes = presents.map(x => x.note);
      const note = !presents.length ? (absentRow ? 'absent in group' : rows.length ? 'not marked in group' : 'not in the session')
        : notes.includes('unsigned') ? 'unsigned' : notes.includes('unread') ? 'unread' : notes.includes('signed') ? 'signed' : notes[0];
      // While the day is still going, not being marked in group yet is normal; it counts once the day is over.
      P.present.push({ name, note, groupSaysAbsent: note === 'absent in group', notInGroup: finished && note === 'not marked in group', noSession: finished && note === 'not in the session',
        noteOpen: finished && note === 'unsigned', unread: finished && note === 'unread' });
      return;
    }
    if (absentRow) {
      const unread = absentRow.note === 'unread';
      const reason = absentRow.reason || (absentRow.note === 'none' ? 'No note yet' : unread ? 'Couldn’t read the note' : 'Not given');
      P.absent.push({ name, kind: absentRow.mark, kindWord: KIND_WORD[absentRow.mark], reason, noReason: NO_REASON.includes(reason), unread, otherList: !!absentRow.otherList,
        signed: absentRow.note === 'signed', noteOpen: finished && absentRow.note === 'unsigned' });
      return;
    }
    const d = dcBy.get(k);
    if (d) { P.discharged.push({ name, date: d.date, type: d.type || '' }); return; }
    P.notMarked.push({ name });
  });
  // In a group session but on neither Attendance list that day (for example still enrolled after leaving).
  ['PHP', 'IOP'].forEach(p => roster[p].forEach((rows, k) => { if (seen.has(p + '|' + k)) return; const r = rows.find(x => x.mark === 'present') || rows[0]; out[p].notOnList.push({ name: fullName(r.name), mark: r.mark, markWord: MARK_WORD[r.mark] || r.mark }); }));
  ['PHP', 'IOP'].forEach(p => { ['present', 'absent', 'notMarked', 'discharged', 'sameName', 'notOnList'].forEach(f => out[p][f].sort((a, b) => a.name.localeCompare(b.name))); });
  const all = f => out.PHP[f].concat(out.IOP[f]);
  const n = {
    present: all('present').length, absent: all('absent').length, notMarked: all('notMarked').length, discharged: all('discharged').length,
    noReason: all('absent').filter(x => x.noReason).length, otherList: all('absent').filter(x => x.otherList).length,
    notesOpen: all('present').filter(x => x.noteOpen).length + all('absent').filter(x => x.noteOpen).length,
    unread: all('present').filter(x => x.unread).length + all('absent').filter(x => x.unread).length + unreadNames,
    groupSaysAbsent: all('present').filter(x => x.groupSaysAbsent).length,
    notInGroup: all('present').filter(x => x.notInGroup).length, noSession: all('present').filter(x => x.noSession).length,
    dupSessions: ['PHP', 'IOP'].filter(p => out[p].sessions > 1).map(p => out[p].sessions + ' ' + p),
    sameName: all('sameName').length, presentNotOnList: all('notOnList').filter(x => x.mark === 'present').length, notOnList: all('notOnList').length,
    sessions: out.PHP.sessions + out.IOP.sessions
  };
  const upToDate = finished && !n.notMarked && !n.noReason && !n.notesOpen && !n.groupSaysAbsent && !n.notInGroup && !n.noSession && !n.unread && !n.sameName && !n.presentNotOnList && !n.otherList && !n.dupSessions.length;
  return { PHP: out.PHP, IOP: out.IOP, n, finished, upToDate, day };
}
// What's still open on a day, in words, with who does it. Empty when nothing is open.
function groupCheckTodo(b) {
  const L = [], n = b.n, s = (x, one, many) => x + ' ' + (x === 1 ? one : many);
  if (n.notMarked) L.push({ text: s(n.notMarked, 'person not marked', 'people not marked'), who: 'Tamara (Morning check)' });
  if (n.noReason) L.push({ text: s(n.noReason, 'absence with no reason', 'absences with no reason'), who: 'Christy or Tamara' });
  if (n.groupSaysAbsent) L.push({ text: s(n.groupSaysAbsent, 'person marked attended but absent in group', 'people marked attended but absent in group'), who: 'Christy' });
  if (n.notInGroup) L.push({ text: s(n.notInGroup, 'person attended but not marked present in group (no note yet)', 'people attended but not marked present in group (no note yet)'), who: 'Christy' });
  if (n.otherList) L.push({ text: s(n.otherList, 'reason that doesn’t match the excused or not-excused mark', 'reasons that don’t match the excused or not-excused mark'), who: 'Christy' });
  if (b.finished && n.notesOpen) L.push({ text: s(n.notesOpen, 'group note not written or signed yet', 'group notes not written or signed yet'), who: 'Connie' });
  if (n.noSession) L.push({ text: s(n.noSession, 'person attended but not in the group session', 'people attended but not in the group session'), who: 'check in LightningStep' });
  if (n.dupSessions.length) L.push({ text: n.dupSessions.join(' and ') + ' group sessions that day (one each is normal)', who: 'check in LightningStep' });
  if (n.presentNotOnList) L.push({ text: s(n.presentNotOnList, 'person present in group but not on the census list', 'people present in group but not on the census list'), who: 'check in LightningStep' });
  if (n.sameName) L.push({ text: s(n.sameName, 'name shared by two people', 'names shared by two people'), who: 'check in LightningStep' });
  if (n.unread) L.push({ text: s(n.unread, 'note or name couldn’t be read', 'notes or names couldn’t be read'), who: 'press Refresh' });
  return L;
}
