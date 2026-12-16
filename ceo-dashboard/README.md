# CEO Dashboard: how it's built

One Tampermonkey userscript, built from the parts in `src/` into `../ceo-dashboard.user.js` (the file Tampermonkey installs).

```
ceo-dashboard.user.js            the built file (top of the repo)
ceo-dashboard/
  build.js                       joins the parts in a fixed order; --check; stops if @version != VERSION
  package.json                   npm run build | npm run check | npm test
  src/core/header.js             Tampermonkey header, VERSION, settings (location 21, program ids, report 14)
  src/shared/dates-and-numbers.js  dates, names, test patients, periods, clinic holidays, the counting rules (tested)
  src/shared/excel-and-csv.js    Excel (.xlsx) and CSV files with no outside code (tested)
  src/core/node-exports.js       node tests stop here
  src/core/data.js               reading LightningStep, read only
  src/core/ui.js                 look and building blocks
  assets/crosshope-logo-dark.webp.b64  CrossHope's dark logo (249x56 WebP, base64); build.js puts it into ui.js
  src/core/frame.js              the dashboard page: top bar, menu, pages, address (#ceo/<page>?p=<period>)
  src/pages/home.js              Home
  src/pages/today.js             Today's check-in
  src/pages/attendance.js        Attendance and census (6-month trend, payer mix, admits and discharges)
  src/pages/money.js             Money and follow-through
  src/pages/report.js            Build a report (Excel, CSV, Copy, Print, Save)
  src/core/launcher.js           the CEO Dashboard button in LightningStep's top bar
  src/core/start.js              starts the right part
  tests/numbers.test.js          node tests (made-up data only)
  docs/CHANGES.md
```

## Where the numbers come from (all LightningStep, CrossHope location 21)

| Number | LightningStep source | Read |
|---|---|---|
| Attended days, charged | Custom report 14 "Attended Days (PHP and IOP days delivered)" | `GET /custom_report/getview/14/filtered_report` |
| Census days (PHP, IOP) | Census by date range | `POST /dbkeymetrics/censusbydaterange` (pgm 219 PHP, 20 IOP) |
| Census today, payer mix, auth dates | Home census | `POST /home/census` |
| Today's check-in | Attendance page lists | `POST /attendance/enrolleddatatable`, `/attendance/attendeddatatable` |
| Admitted, discharged | Admissions dashboard | `POST /dbadmission/findAdmissions`, `/findDischarges` |
| Money | Charges, Claims and Payments dashboards | `GET .../datatables` lists |

The only POSTs the script can send are those list reads (`READ_POSTS` in `src/core/data.js`). Test and demo patients are left out by name (`isTestName`).

Counting rules: attended days are days marked present (PHP and IOP, as named in LightningStep). Census days are days admitted, weekends included. "Showed up" is attended days out of census days on weekdays that have at least one mark, so a closed day doesn't pull it down. Weekdays with people on the census and no marks are listed as "not marked".
