
// ---------- reading LightningStep (read only) ----------
// Inside LightningStep (Tampermonkey), every read uses the signed-in person's own LightningStep login, like their own
// clicks would. In the web app, the same reads go through the app's server (see webFetch below).
// The only POSTs allowed are LightningStep's own list reads below; nothing here can save, change or delete.
const READ_POSTS = ['/home/census', '/attendance/enrolleddatatable', '/attendance/attendeddatatable', '/dbkeymetrics/censusbydaterange', '/dbadmission/findAdmissions', '/dbadmission/findDischarges'];
const XH = { 'X-Requested-With': 'XMLHttpRequest' };
const JH = Object.assign({ Accept: 'application/json' }, XH);
class SignedOut extends Error { constructor() { super('LightningStep signed you out'); this.signedOut = true; } }
const SESSION = { csrf: null, user: '', at: 0, admin: false };
const looksSignedOut = (r, t) => /\/auth\/login|\/login\b/.test(r.url || '') || /name="password"/.test(t || '');

// Web app (WEB): every read goes to the app's own server, which checks the Microsoft sign-in and passes only these
// same list reads on to LightningStep. 401 = the Microsoft sign-in ended; the server keeps its own LightningStep sign-in.
const API = '/api/ls';
async function webFetch(u, init) {
  const r = await fetch(u, Object.assign({ credentials: 'same-origin', cache: 'no-store', redirect: 'manual' }, init));
  if (r.status === 401 || r.type === 'opaqueredirect' || (r.status >= 300 && r.status < 400)) throw new SignedOut(); // sent to Microsoft sign-in
  // 0.5.1: when the Microsoft sign-in has ended, App Service answers with its own page ("Redirecting to…", 200) or a
  // bare 403. The dashboard's server only ever answers JSON or plain text, so an HTML page or a 403 with no JSON
  // means "sign in again", not a LightningStep problem.
  const ct = r.headers.get('content-type') || '';
  if (/text\/html/i.test(ct) || ((r.status === 401 || r.status === 403) && !/json/i.test(ct))) throw new SignedOut();
  if (!r.ok) { let m = r.status + ' on ' + u.replace(API, '').split('?')[0]; try { const j = await r.clone().json(); if (j && j.problem) m = j.problem; } catch (e) { /* not JSON */ } throw new Error(m); }
  return r;
}
const webJson = async r => { const t = await r.text(); if (!/^\s*[\{\[]/.test(t)) throw new Error('The dashboard server didn’t send data'); return JSON.parse(t); };
async function boot(force) {
  if (SESSION.csrf && !force && Date.now() - SESSION.at < 20 * 60e3) return SESSION;
  if (WEB) { const j = await webJson(await webFetch('/api/me', { headers: JH })); SESSION.csrf = 'web'; SESSION.user = j.name || ''; SESSION.admin = !!j.admin; SESSION.at = Date.now(); return SESSION; }
  const r = await fetch('/home', { credentials: 'include', headers: XH }); const h = await r.text();
  if (looksSignedOut(r, h)) throw new SignedOut();
  SESSION.csrf = (h.match(/name="csrf-token" content="([^"]+)"/) || [])[1] || null;
  SESSION.user = (h.match(/current_user_name\s*=\s*['"]([^'"]*)/) || [])[1] || (h.match(/id="currentUserName" value="([^"]*)"/) || [])[1] || '';
  SESSION.at = Date.now();
  return SESSION;
}
async function getText(u) { if (WEB) return (await webFetch(API + u, { headers: XH })).text(); const r = await fetch(u, { credentials: 'include', headers: XH }); const t = await r.text(); if (looksSignedOut(r, t)) throw new SignedOut(); if (!r.ok) throw new Error(r.status + ' on ' + u.split('?')[0]); return t; }
async function getJ(u) { if (WEB) return webJson(await webFetch(API + u, { headers: JH })); const r = await fetch(u, { credentials: 'include', headers: JH }); const t = await r.text(); if (looksSignedOut(r, t)) throw new SignedOut(); if (!r.ok) throw new Error(r.status + ' on ' + u.split('?')[0]); if (!/^\s*[\{\[]/.test(t)) throw new SignedOut(); return JSON.parse(t); }
async function postJ(u, o) {
  if (!READ_POSTS.includes(u)) throw new Error('Not a read: ' + u);
  if (WEB) return webJson(await webFetch(API + u, { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, JH), body: JSON.stringify(o) }));
  await boot();
  const body = new URLSearchParams(Object.assign({ _token: SESSION.csrf }, o)).toString();
  let r = await fetch(u, { method: 'POST', credentials: 'include', headers: Object.assign({ 'X-CSRF-TOKEN': SESSION.csrf, 'Content-Type': 'application/x-www-form-urlencoded' }, JH), body });
  if (r.status === 419) { await boot(true); r = await fetch(u, { method: 'POST', credentials: 'include', headers: Object.assign({ 'X-CSRF-TOKEN': SESSION.csrf, 'Content-Type': 'application/x-www-form-urlencoded' }, JH), body: new URLSearchParams(Object.assign({ _token: SESSION.csrf }, o)).toString() }); }
  const t = await r.text(); if (looksSignedOut(r, t)) throw new SignedOut(); if (!r.ok) throw new Error(r.status + ' on ' + u); if (!/^\s*[\{\[]/.test(t)) throw new SignedOut();
  return JSON.parse(t);
}
const rowsOf = j => Array.isArray(j) ? j : (j && Array.isArray(j.data) ? j.data : []);
const CACHE = new Map();
function cached(key, f) { if (!CACHE.has(key)) CACHE.set(key, f().catch(e => { CACHE.delete(key); throw e; })); return CACHE.get(key); }
function clearCache() { CACHE.clear(); SESSION.at = 0; }
async function inPieces(from, to, kind, one) { const parts = await Promise.all(monthPieces(from, to).map(([a, b]) => cached(kind + ':' + a + ':' + b, () => one(a, b)))); return [].concat(...parts); }
const CROSSHOPE = s => /cross\s*hope/i.test(stripTags(s));

// Attended days: LightningStep's own report 14 (one row per person per day marked attended). Same numbers as the report screen.
function attendedRows(from, to) {
  return inPieces(from, to, 'att', async (a, b) => {
    const q = new URLSearchParams();
    q.append('filters[0][id]', 'startdate'); q.append('filters[0][val]', a);
    q.append('filters[1][id]', 'stopdate'); q.append('filters[1][val]', b);
    q.append('filters[2][id]', 'location_filter'); q.append('filters[2][val][]', LOCATION_ID);
    q.append('filters[3][id]', 'program_filter'); q.append('filters[3][val]', '0');
    const h = await getText('/custom_report/getview/' + ATTENDED_REPORT + '/filtered_report?' + q.toString());
    const d = new DOMParser().parseFromString(h, 'text/html'); const t = d.querySelector('table');
    if (!t) throw new Error('The Attended Days report came back empty');
    const head = [...t.querySelectorAll('thead th')].map(th => th.textContent.trim().toLowerCase());
    const ix = n => head.indexOf(n);
    const I = { date: ix('date'), last: ix('last name'), first: ix('first name'), mrn: ix('mrn'), program: ix('program'), payor: ix('payor'), location: ix('location'), charged: ix('charged') };
    if (Object.values(I).some(i => i < 0)) throw new Error('The Attended Days report has different columns now: ' + head.join(', '));
    return [...t.querySelectorAll('tbody tr')].map(tr => { const c = [...tr.cells].map(x => x.textContent.trim()); return { date: toIso(c[I.date]), name: (c[I.first] + ' ' + c[I.last]).trim(), mrn: c[I.mrn], program: dayProgram(c[I.program]), payor: c[I.payor], location: c[I.location], charged: c[I.charged] === '1' }; })
      .filter(r => r.date && CROSSHOPE(r.location) && !isTestName(r.name) && r.program);
  });
}
// Census days: LightningStep's census by date range (one row per person per day admitted, weekends included), PHP and IOP
function censusRows(from, to) {
  return inPieces(from, to, 'cen', async (a, b) => {
    const parts = await Promise.all(GROUP_PROGRAM_IDS.map(async ([prog, id]) => {
      const j = await postJ('/dbkeymetrics/censusbydaterange', { datefrom: a, dateto: b, pgm_id: id, location_id: LOCATION_ID });
      return (j.alldata || []).filter(r => String(r.location_id) === LOCATION_ID)
        .map(r => ({ date: toIso(r.datedoc), name: ((r.fname || '') + ' ' + (r.lname || '')).trim(), mrn: r.mrn, client: r.client_id, program: dayProgram(r.pgmname) || prog, payor: stripTags(r.payor) }))
        .filter(r => r.date && !isTestName(r.name)); // member IDs in this feed are dropped here and never kept
    }));
    // 0.8.1 review: a move between a program and its copy (219 and 233, say) could list the move day in both; count it once.
    const seen = new Set();
    return [].concat(...parts).filter(r => { const k = (r.client || r.mrn) + '|' + r.date + '|' + r.program; if (seen.has(k)) return false; seen.add(k); return true; });
  });
}
// Everyone on the census right now (all programs), with payer and authorization dates
function censusNow() {
  return cached('now', async () => {
    const j = await postJ('/home/census', { draw: 1, start: 0, length: 5000 });
    return rowsOf(j).filter(r => CROSSHOPE(r.location)).map(r => {
      const cid = (String(r.name || '').match(/client\/index\/(\d+)/) || [])[1] || r.client_id;
      const link = (String(r.name || '').match(/<a[^>]*>([\s\S]*?)<\/a>/) || [])[1];
      return { name: fullName(link != null ? link : String(r.name || '').split(/<br/i)[0]), mrn: stripTags(r.mrn), client: String(cid || ''), inquiry: String(r.inquiry_id || ''), program: stripTags(r.pgmname), payor: stripTags(r.payor), authTo: toIso(r.authorized_to), authLevel: stripTags(r.authloc), projDc: toIso(r.dateprojdc), started: toIso(r.datepgmadmission), referral: refOrg(r.refsrc), gender: stripTags(r.gender), age: stripTags(r.age), counselor: stripTags(r.pricouns).split(' | ')[0] };
    }).filter(r => !isTestName(r.name));
  });
}
// One day's PHP/IOP list from the Attendance page: who was on the list and who was marked attended
function attendanceDay(iso) {
  return cached('day:' + iso, async () => {
    const o = { draw: 1, start: 0, length: 3000, location_id: LOCATION_ID, datechosen: iso, service_id: 0 };
    const [e, a] = await Promise.all([postJ('/attendance/enrolleddatatable', o), postJ('/attendance/attendeddatatable', o)]);
    const keep = r => ({ name: stripTags(r.name), program: dayProgram(stripTags(r.programname)) });
    const ok = r => r.program && !isTestName(r.name);
    return { enrolled: rowsOf(e).map(keep).filter(ok), attended: rowsOf(a).map(keep).filter(ok) };
  });
}
// Census days for every clinic program, one row per person per day (Gaba/Springs nursing homes left out, no names kept).
// Program 83 holds both OBOT/OP and the nursing homes, so it's the big one (about 14,000 rows a month): 3 months at a time.
async function pool(items, n, f) { const out = new Array(items.length); let i = 0; await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => { while (i < items.length) { const k = i++; out[k] = await f(items[k], k); } })); return out; }
function clinicCensusRows(from, to) {
  return pool(monthPieces(from, to), 3, ([a, b]) => cached('ccen:' + a + ':' + b, async () => {
    const parts = await Promise.all(CLINIC_PGM_IDS.map(async id => {
      const j = await postJ('/dbkeymetrics/censusbydaterange', { datefrom: a, dateto: b, pgm_id: id, location_id: LOCATION_ID });
      const out = [];
      (j.alldata || []).forEach(r => { if (String(r.location_id) !== LOCATION_ID) return; const program = clinicProgram(r.pgmname); if (!program || isTestName((r.fname || '') + ' ' + (r.lname || ''))) return; const date = toIso(r.datedoc); if (date) out.push({ date, client: String(r.client_id || r.mrn || ''), program, payor: stripTags(r.payor) }); });
      return out;
    }));
    return [].concat(...parts);
  })).then(L => [].concat(...L));
}
// Each person's referral source: the organization from today's census when it has one ("Person | Organization"),
// else the latest admission's referral (the admissions list only has the person).
function refOrg(v) { const parts = stripTags(v).split(' | ').map(x => x.trim()); return parts[1] || parts[0] || ''; }
function referralByClient(to) {
  return Promise.all([admissions('2024-01-01', to), censusNow()]).then(([L, now]) => { const m = new Map(); L.slice().sort((a, b) => a.date < b.date ? -1 : 1).forEach(r => { if (r.client && r.referral) m.set(r.client, r.referral); }); now.forEach(r => { if (r.client && r.referral) m.set(r.client, r.referral); }); return m; });
}
function admissions(from, to) {
  return cached('adm:' + from + ':' + to, async () => rowsOf(await postJ('/dbadmission/findAdmissions', { draw: 1, start: 0, length: -1, datefrom: from, dateto: to, locationId: LOCATION_ID }))
    .map(r => ({ date: toIso(r.dateadmission), name: stripTags(r.clientlink), client: (String(r.clientlink || '').match(/client\/index\/(\d+)/) || [])[1] || '', program: stripTags(r.program), referral: stripTags(r.refsrc).split(' | ')[0] }))
    .filter(r => !isTestName(r.name)));
}
function discharges(from, to) {
  return cached('dc:' + from + ':' + to, async () => rowsOf(await postJ('/dbadmission/findDischarges', { draw: 1, start: 0, length: -1, datefrom: from, dateto: to, locationId: LOCATION_ID }))
    .map(r => ({ date: toIso(r.datedischarge), admitted: toIso(r.dateadmission), name: stripTags(r.clientlink), client: (String(r.clientlink || '').match(/client\/index\/(\d+)/) || [])[1] || '', program: stripTags(r.program), type: stripTags(r.dctype) }))
    .filter(r => !isTestName(r.name)));
}
// Malky's master billing sheet (0.6.0, web app only): her PHP and IOP lines from the app's server, read only, with the
// signed-in person's own Microsoft permission. A problem (sign in again, not shared with you, a newer copy you can't
// open) comes back as { problem, signIn, notShared, newerCopy } so the page can say what to do; it never stops the page.
function malkyRows(from, to) {
  if (!WEB) return Promise.resolve(null);
  return cached('malky:' + from + ':' + to, async () => {
    const r = await fetch('/api/malky?from=' + from + '&to=' + to, { credentials: 'same-origin', cache: 'no-store', redirect: 'manual', headers: JH });
    if (r.type === 'opaqueredirect' || (r.status >= 300 && r.status < 400) || /text\/html/i.test(r.headers.get('content-type') || '')) throw new SignedOut();
    let j = null; try { j = await r.json(); } catch (e) { /* not JSON */ }
    if (!r.ok) return Object.assign({ problem: (j && j.problem) || 'Couldn’t read Malky’s sheet (' + r.status + ').' }, j || {});
    if (!j || !Array.isArray(j.rows)) return { problem: 'The dashboard server didn’t send Malky’s sheet.' };
    return j;
  });
}
// The day's PHP and IOP group check (0.7.0, web app only): each person's group mark, whether their note is signed, and
// for an absence the reason's category, from the app's server (/api/daycheck). Never a note's words. A problem comes back
// as { problem } so the Today page can say so; it never stops the page.
function dayCheck(iso) {
  if (!WEB) return Promise.resolve(null);
  return cached('daycheck:' + iso, async () => {
    const r = await fetch('/api/daycheck?day=' + iso, { credentials: 'same-origin', cache: 'no-store', redirect: 'manual', headers: JH });
    const ct = r.headers.get('content-type') || '';
    // Same rule as webFetch: a redirect, a 401, or App Service's own page means the Microsoft sign-in ended. An Azure
    // error page on a slow read (5xx) is a problem to show, not a sign-in.
    if (r.type === 'opaqueredirect' || (r.status >= 300 && r.status < 400) || r.status === 401 || (r.status < 500 && /text\/html/i.test(ct)) || (r.status === 403 && !/json/i.test(ct))) throw new SignedOut();
    let j = null; try { j = await r.json(); } catch (e) { /* not JSON */ }
    if (!r.ok) return { problem: (j && j.problem) || 'Couldn’t read the group sessions (' + r.status + ').' };
    if (!j || !Array.isArray(j.rows)) return { problem: 'The dashboard server didn’t send the group sessions.' };
    return j;
  });
}
// Billing lists (the same lists the Claims, Charges and Payments dashboards show)
const DT = '?draw=1&start=0&length=5000';
const MONEY_FEEDS = { cq: '/financialdashboard/claimsqueue/datatables', chg: '/financialdashboard/chargesqueue/datatables', dra: '/claimsdashboard/drafted/datatables', rej: '/claimsdashboard/rejected/datatables', den: '/claimsdashboard/denials/datatables', inp: '/claimsdashboard/inprocess/datatables', era: '/insurancepayment/unallocatedinsurance/datatables' };
function moneyFeed(k) { return cached('money:' + k, async () => { const L = rowsOf(await getJ(MONEY_FEEDS[k] + DT)); return k === 'era' ? L : L.filter(r => { const l = stripTags(r.location || r.locationname || ''); return !l || CROSSHOPE(l); }); }); }
