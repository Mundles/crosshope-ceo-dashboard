# CEO Dashboard: how it's built

One Tampermonkey userscript, built from the parts in `src/` into `../ceo-dashboard.user.js` (the file Tampermonkey installs).

```
ceo-dashboard.user.js            the built file (top of the repo): the one file Tampermonkey installs
ceo-dashboard/
  build.js                       joins the parts in a fixed order; --check; stops if @version != VERSION
  package.json                   npm run build | npm run check | npm test
  assets/crosshope-logo-dark.webp.b64  CrossHope's dark logo (355x80 WebP, base64); build.js puts it into ui.js
  src/core/header.js             Tampermonkey header, VERSION, settings (location 21, program ids, report 14)
  src/shared/dates-and-numbers.js  dates, names, test patients, periods, clinic holidays, the counting rules (tested)
  src/shared/excel-and-csv.js    Excel (.xlsx) and CSV files with no outside code (tested)
  src/shared/census-and-stays.js every clinic program: census, payer type, length of stay (tested)
  src/shared/compare.js          the up and down lines: which stretch to compare with, and the words (tested)
  src/shared/board.js            Board summary figures, a month against the month before (tested)
  src/core/node-exports.js       node tests stop here
  src/core/data.js               reading LightningStep, read only
  src/core/ui.js                 look and building blocks (tiles, the compared-with line, tables, charts)
  src/core/frame.js              the dashboard page: top bar, menu, pages, address (#ceo/<page>?...)
  src/pages/home.js              Home
  src/pages/today.js             Today's check-in
  src/pages/attendance.js        Attendance (6-month trend, payer mix, admits and discharges)
  src/pages/census.js            Census and stays (every clinic program, today or any dates, grouped any way)
  src/pages/board.js             Board summary (print, PDF, Excel, copy for email)
  src/pages/money.js             Money and follow-through
  src/pages/report.js            Build a report (Excel, CSV, Copy, Print, Save)
  src/core/launcher.js           the CEO Dashboard button in LightningStep's top bar
  src/core/start.js              starts the right part
  tests/numbers.test.js          node tests, made-up data only (dates, counting, files)
  tests/census.test.js           node tests: census, payer types, stays
  tests/compare.test.js          node tests: the compared-with lines and the Board summary
  docs/CHANGES.md                what changed in each version
```

## Where the numbers come from (all LightningStep, CrossHope location 21)

| Number | LightningStep source | Read |
|---|---|---|
| Attended days, charged | Custom report 14 "Attended Days (PHP and IOP days delivered)" | `GET /custom_report/getview/14/filtered_report` |
| Census days (PHP, IOP) | Census by date range | `POST /dbkeymetrics/censusbydaterange` (pgm 219 PHP, 20 IOP) |
| Census and stays, Board summary (every clinic program) | Census by date range | the same read, pgm 219, 20, 21, 83, 1, 230, 233; Gaba/Springs rows in 83 left out by name |
| Census today, payer mix, auth dates | Home census | `POST /home/census` |
| Today's check-in | Attendance page lists | `POST /attendance/enrolleddatatable`, `/attendance/attendeddatatable` |
| Admitted, discharged | Admissions dashboard | `POST /dbadmission/findAdmissions`, `/findDischarges` |
| Money | Charges, Claims and Payments dashboards | `GET .../datatables` lists |

The only POSTs the script can send are those list reads (`READ_POSTS` in `src/core/data.js`). Test and demo patients are left out by name (`isTestName`).

Counting rules: attended days are days marked present (PHP and IOP, as named in LightningStep). Census days are days admitted, weekends included. "Showed up" is attended days out of census days on weekdays that have at least one mark, so a closed day doesn't pull it down. Weekdays with people on the census and no marks are listed as "not marked".

Compared-with lines: each tile is compared with the same stretch before (`src/shared/compare.js`). A stretch that reaches today compares finished days only. Year to date has none: LightningStep has no CrossHope history before 2026.

## Updating
1. Change the parts in `src/`, raise `@version` and `VERSION` in `src/core/header.js`, add a line to `docs/CHANGES.md`.
2. `npm run build`, then `npm test`.
3. Test on a branch first (load the commit-pinned raw file in a test tab). Push to `main` only when it's ready: Abigail's Tampermonkey installs from main.
