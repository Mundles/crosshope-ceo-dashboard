#!/usr/bin/env node
// Builds the one file Tampermonkey installs: ../ceo-dashboard.user.js
//
//   node ceo-dashboard/build.js           join the parts below, in this order, and write the file
//   node ceo-dashboard/build.js --check   only check that the file matches the parts (exit 1 if not)
//
// Tampermonkey (on Abigail's Chrome) installs and updates from
// https://raw.githubusercontent.com/Mundles/crosshope-ceo-dashboard/main/ceo-dashboard.user.js
// so the built file stays at the top of the repo. Edit the parts in src/, never the built file.
//
// The parts are plain pieces of one script, joined end to end (one function opens in core/header.js and
// closes in core/start.js). Keep the order. Everything before core/node-exports.js needs no page and is tested with node.
'use strict';
const fs = require('fs');
const path = require('path');

const PARTS = [
  'core/header.js',               // Tampermonkey header, version, settings
  'shared/dates-and-numbers.js',  // dates, names, the counting rules (tested)
  'shared/excel-and-csv.js',      // Excel and CSV files (tested)
  'shared/census-and-stays.js',   // census, length of stay, every clinic program (tested)
  'shared/compare.js',            // compared with the stretch before (tested)
  'shared/board.js',              // board summary figures (tested)
  'shared/malky-match.js',        // checked against Malky's sheet (tested)
  'shared/day-check.js',          // the day's group check: absences, reasons, notes (tested)
  'shared/feedback-rules.js',     // the feature/problem button: voice memo WAV, session log (tested)
  'core/node-exports.js',         // node tests stop here
  'core/data.js',                 // reading LightningStep (read only)
  'core/ui.js',                   // look and building blocks
  'core/malky-ui.js',             // Malky's sheet on the pages (web app only)
  'core/frame.js',                // the dashboard page: top bar, menu, pages, address
  'core/tour.js',                 // light and dark, and the first-visit tour (0.8.0)
  'core/feedback.js',             // "Request a feature or report a problem" (0.9.0, web app only)
  'pages/home.js',
  'pages/today.js',
  'pages/attendance.js',
  'pages/census.js',
  'pages/board.js',
  'pages/money.js',
  'pages/report.js',
  'pages/requests.js',            // Mendy's Requests page (0.9.0, web app only)
  'core/launcher.js',             // the button in LightningStep's top bar
  'core/start.js'
];

const here = __dirname;
const out = path.join(here, '..', 'ceo-dashboard.user.js');
const logo = fs.readFileSync(path.join(here, 'assets', 'crosshope-logo-dark.webp.b64'), 'utf8').trim();
if (!/^[A-Za-z0-9+/]+=*$/.test(logo) || !logo.startsWith('UklGR')) { console.error('assets/crosshope-logo-dark.webp.b64 is not a base64 WebP'); process.exit(1); }
const joined = PARTS.map(p => fs.readFileSync(path.join(here, 'src', p), 'utf8')).join('');
if (joined.split('@@LOGO_WEBP_B64@@').length !== 2) { console.error('The logo placeholder must appear once, in core/ui.js'); process.exit(1); }
const star = fs.readFileSync(path.join(here, 'assets', 'app-icon-small.svg'), 'utf8').trim();
if (!/^<svg [^>]*>[\s\S]*<\/svg>$/.test(star) || /'|\n/.test(star)) { console.error('assets/app-icon-small.svg must be one line of SVG with no single quotes'); process.exit(1); }
if (joined.split('@@STAR_ICON_SVG@@').length !== 2) { console.error('The tab-icon placeholder must appear once, in core/ui.js'); process.exit(1); }
const built = joined.replace('@@LOGO_WEBP_B64@@', () => logo).replace('@@STAR_ICON_SVG@@', () => star);

const all = [];
(function walk(dir, rel) {
  for (const n of fs.readdirSync(dir)) {
    const f = path.join(dir, n), r = rel ? rel + '/' + n : n;
    if (fs.statSync(f).isDirectory()) walk(f, r); else if (n.endsWith('.js')) all.push(r);
  }
})(path.join(here, 'src'), '');
const missing = all.filter(f => !PARTS.includes(f));
if (missing.length) { console.error('These parts are not in PARTS: ' + missing.join(', ')); process.exit(1); }

const hv = (built.match(/@version\s+(\S+)/) || [])[1], cv = (built.match(/const VERSION = '([^']+)'/) || [])[1];
if (hv !== cv) { console.error('@version ' + hv + ' and VERSION ' + cv + ' differ'); process.exit(1); }

// 0.5.0: the same parts also make the web-app copy (web/ceo-dashboard.web.js) for the CEO web app on Azure.
// Only two things differ: WEB is true, and the Tampermonkey header block is left out. The web app's server
// (connector repo, ceo-web/) copies this file in with scripts/vendor-ceo-web.mjs.
const webOut = path.join(here, '..', 'web', 'ceo-dashboard.web.js');
if (built.split('/*@@WEB@@*/false').length !== 2) { console.error('The WEB switch must appear once, in core/header.js'); process.exit(1); }
const ub = built.indexOf('// ==UserScript=='), ue = built.indexOf('// ==/UserScript==');
if (ub !== 0 || ue < 0) { console.error('core/header.js must start with the Tampermonkey header block'); process.exit(1); }
const web = '// CrossHope CEO Dashboard ' + hv + ', web-app build. Made by ceo-dashboard/build.js from the same parts as\n' +
  '// ceo-dashboard.user.js. Do not edit; edit ceo-dashboard/src and rebuild.\n' +
  built.slice(ue + '// ==/UserScript=='.length).replace(/^\s*\n/, '').replace('/*@@WEB@@*/false', '/*@@WEB@@*/true');

if (process.argv.includes('--check')) {
  const cur = fs.existsSync(out) ? fs.readFileSync(out, 'utf8') : '';
  if (cur !== built) { console.error('ceo-dashboard.user.js is not the same as the parts. Run: node ceo-dashboard/build.js'); process.exit(1); }
  const curW = fs.existsSync(webOut) ? fs.readFileSync(webOut, 'utf8') : '';
  if (curW !== web) { console.error('web/ceo-dashboard.web.js is not the same as the parts. Run: node ceo-dashboard/build.js'); process.exit(1); }
  console.log('OK: ceo-dashboard.user.js and web/ceo-dashboard.web.js match the parts (version ' + hv + ')');
} else {
  fs.writeFileSync(out, built);
  fs.mkdirSync(path.dirname(webOut), { recursive: true });
  fs.writeFileSync(webOut, web);
  console.log('Wrote ceo-dashboard.user.js and web/ceo-dashboard.web.js, version ' + hv + ', ' + built.length + ' bytes');
}
