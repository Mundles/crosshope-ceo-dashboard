# Changes

## 0.9.0 (18 Dec 2026): Request a feature or report a problem
- A speech-bubble button next to the question mark on every page (web app). It opens a form: Request a feature or Report a problem, her words, up to 4 pictures or screenshots, a voice memo of up to 2 minutes, and a picture of the page (tick box).
- The visit's activity goes with it: pages opened, each read with its status and time, errors. Kept in memory only; nothing is stored in the browser.
- The web app's server turns the voice memo into text and emails it all from the person's own Microsoft account to Mendy.
- New Requests page, Mendy only: reads the request emails back from his mailbox.
- The tour has a stop for the new button.
- Top bar: with four round buttons, the "Updated" time moves into the Refresh button's tooltip between 761 and 1079 px and on phones under 541 px, the "CEO Dashboard" chip hides up to 1259 px, and phones under 360 px get slightly smaller buttons. Checked at every width from 320 to 1600 px: nothing wraps.
- Requests page: the voice memo loads as a blob so it plays on iPhone Safari.
- Review fixes: a microphone that sends no sound stops after 2 seconds with a message (iPhone can hand over a silent one); an ended Microsoft sign-in shows a Sign in again link (reloading doesn't renew it); a dropped connection says it may have gone through; a partly sent request says which part went; long unbroken text wraps on a phone; pictures on the Requests page open full size on top of the page instead of a new tab (which would leave the home-screen app).
- Second review: the silent-microphone check reads every sample and waits 3 seconds (headsets that send exact silence); "may have gone through" only after the request was actually sent; no doubled "Try again"; the picture viewer keeps focus and closes when the page changes.

## 0.4.0 (17 Dec 2026): compared with before, Board summary
- Every tile on Home, Attendance and Census and stays gets an up or down line against the same stretch before (month so far vs the same days last month; a whole month vs the month before; week and day vs 7 days earlier; your own dates vs the same length just before). Stretches that reach today compare finished days only, and say which dates. Year to date has none (no CrossHope history before 2026).
- New Board summary page: any month against the month before, or this month so far. One printed page, PDF, Excel, or copy for email. Counts only.
- Devoted Health counts as Medicare Advantage.
- Christmas on a Saturday (2027, 2032): Christmas is kept Friday the 24th and Christmas Eve moves to Thursday the 23rd (Mendy, 17 Dec).

## 0.3.1 (17 Dec 2026): fixes from the fresh-eyes review
The reviewer re-checked November and year to date against LightningStep's own tables: everything matched (census days and people by program, average daily census 106.7, people per week 110.3, stays PHP 12.7 and IOP 7.3 days, attendance rate 86%, today's clinic census 114, year to date 77.0 and 211 people).
- **Attendance rate counts finished days only.** Today is left out until it's over; before, one mark this morning put all of today's census in the count (1 of 4 marked counted as 25%). Same rule on Home, Attendance, Build a report and Census and stays. Weekdays nobody marked stay out of the rate and are now named next to it on Census and stays.
- **"Whole stay" taken out.** It joined none of 2026's 18 "Transfer to Different Level of Care" discharges: most go to care outside CrossHope.
- **Stays and days in care by program.** PHP and IOP lead; OP and OBOT/OP are listed beside them, never blended (year to date: PHP about 19 days, OBOT/OP about 136).
- **Home leads with the clinic census** (114), with the Gaba/Springs homes beside it; "no payer set" counts the clinic only (Home and Money).
- **Referral source** uses the organization when the census has it ("Person | Organization"), else the person from the admission.
- Share is left off week and month rows. Picked dates stop at today. CSV cells starting with = + - @ get a leading apostrophe. The Attendance page's day list button says it has names.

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
