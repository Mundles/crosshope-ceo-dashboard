# CrossHope CEO Dashboard

A read-only Tampermonkey userscript for LightningStep (chtc.lightningstep.com), built for Abigail Stoll, CrossHope's CEO.

- A **CEO Dashboard** button sits in the middle of LightningStep's top bar. It opens the dashboard in its own tab (the same tab each time). The small arrow next to it jumps straight to one view.
- The dashboard runs on LightningStep's `robots.txt` page at `#ceo/...`, so it uses the person's own LightningStep sign-in. It reads LightningStep and sends nothing anywhere else.
- Nothing in it saves, changes or deletes anything in LightningStep.
- No patient data is in this repo, and none is kept in the browser's storage. Saved reports keep only their settings (dates, programs, split).

## Install (Chrome)
1. Install Tampermonkey from the Chrome Web Store. On the Extensions page, open Tampermonkey's Details and turn on **Allow User Scripts**.
2. Open https://raw.githubusercontent.com/Mundles/crosshope-ceo-dashboard/main/ceo-dashboard.user.js and click **Install**.
3. Sign in to LightningStep. The blue **CEO Dashboard** button shows in the top bar.

Tampermonkey checks this address for new versions on its own schedule.

## What's in it
See [ceo-dashboard/README.md](ceo-dashboard/README.md).
