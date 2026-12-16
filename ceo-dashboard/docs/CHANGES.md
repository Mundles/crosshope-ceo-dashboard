# Changes

## 0.2.0 (16 Dec 2026)
- The top bar shows CrossHope's dark horizontal logo from crosshopetreatment.com, 40 px tall (built into the script, nothing loads from outside).
- Day-by-day chart: on a full month the top number is attended only (point at a day for the census), so the numbers no longer run together. "none" is in orange. A closed day shows a "Closed" marker instead of bars.
- Menu icons no longer shrink next to long names (Money and follow-through).
- Clinic holidays (Mendy's pick): New Year's Day, Memorial Day, July 4, Labor Day, Thanksgiving and the day after, Christmas Eve and Christmas. Saturday holidays are kept the Friday before, Sunday holidays the Monday after; Christmas Eve only on a weekday. A holiday with nobody marked shows as "closed" on the chart, isn't counted as a weekday not marked, and today isn't flagged. A holiday with anyone marked present counts as an open day.
- Fixed: Home's "marked so far today" line counted only the people not yet marked as the day's list (LightningStep's enrolled list drops people once they're marked), so once marking started the line could vanish or show the wrong total. Today's check-in page was already right.
- Still opens to Home, this month.

## 0.1.0 (16 Dec 2026)
First version, from the mockup Mendy approved (look A, clean white). Home, Today's check-in, Attendance and census (with a 6-month trend), Money and follow-through, Build a report (Excel, CSV, Copy, Print, Save). CEO Dashboard button with a quick-jump menu in LightningStep's top bar. Full names in lists. Read only.
