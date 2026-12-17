# Changes

## 0.3.0 (17 Dec 2026)
Abigail's list (her voice notes to Mendy, 16 Dec) and Mendy's answers (17 Dec, about 1:40 AM ET).
- New page **Census and stays**, for every clinic program: PHP, IOP, OP, OBOT/OP and OBOT. The Gaba/Springs nursing homes are left out. "IOP. 1" and "PHP." count with IOP and PHP.
  - **Today:** everyone on the census now, grouped by program, payer, payer type, referral source, gender, age group or counselor. Also admitted and discharged in the last 7 days, and the average days in care so far.
  - **Any dates** (this week, this month, last month, last 3 months, year to date, or picked dates up to 13 months), grouped by program, payer, payer type, referral source, week or month.
    - Average daily census: census days divided by calendar days.
    - People served, and average people per week and per month (over whole weeks and months inside the dates).
    - Average and middle (median) length of stay by program, plus the whole stay with a PHP-to-IOP step-down joined.
    - How people left (discharge types), admissions, discharges.
    - Attendance rate for PHP and IOP.
  - Program buttons turn each program on or off. Excel, CSV, Copy and Print hold counts only, no patient names.
  - Payer type is grouped from the payer's name; Medicaid PASSE is CareSource and Arkansas Total Care.
  - Same-day stays (admitted and discharged the same day, usually a correction) are counted but left out of the averages.
- "Attendance and census" is now "Attendance" (PHP and IOP). The launcher menu has "Census and stays".
- Tests: tests/census.test.js (5 tests on made-up data).

## 0.2.0 (16 Dec 2026)
- The top bar shows CrossHope's dark horizontal logo from crosshopetreatment.com, 40 px tall (built into the script, nothing loads from outside).
- Day-by-day chart: on a full month the top number is attended only (point at a day for the census), so the numbers no longer run together. "none" is in orange. A closed day shows a "Closed" marker instead of bars.
- Menu icons no longer shrink next to long names (Money and follow-through).
- Clinic holidays (Mendy's pick): New Year's Day, Memorial Day, July 4, Labor Day, Thanksgiving and the day after, Christmas Eve and Christmas. Saturday holidays are kept the Friday before, Sunday holidays the Monday after; Christmas Eve only on a weekday. A holiday with nobody marked shows as "closed" on the chart, isn't counted as a weekday not marked, and today isn't flagged. A holiday with anyone marked present counts as an open day.
- Fixed: Home's "marked so far today" line counted only the people not yet marked as the day's list (LightningStep's enrolled list drops people once they're marked), so once marking started the line could vanish or show the wrong total. Today's check-in page was already right.
- Still opens to Home, this month.

## 0.1.0 (16 Dec 2026)
First version, from the mockup Mendy approved (look A, clean white). Home, Today's check-in, Attendance and census (with a 6-month trend), Money and follow-through, Build a report (Excel, CSV, Copy, Print, Save). CEO Dashboard button with a quick-jump menu in LightningStep's top bar. Full names in lists. Read only.
