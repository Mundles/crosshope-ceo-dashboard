# Browser checks (Playwright, made-up data only)

These drive the CEO web app's local preview with Python Playwright and Chrome. They never touch the live site,
LightningStep or Microsoft: the preview serves the made-up LightningStep, Malky sheet and request store from the
connector repo's `test/` folder.

## Run
1. In the connector repo (Mundles/crosshope-lightningstep-connector), vendor this page and start two previews:
   ```
   node scripts/vendor-ceo-web.mjs <this repo>
   TZ=America/Chicago node test/ceo-web-preview.mjs 8099                      # Mendy's view (Requests page)
   PREVIEW_ADMIN=no PREVIEW_SPEECH=no TZ=America/Chicago node test/ceo-web-preview.mjs 8098   # Abigail's view
   ```
2. Here: `mkdir -p shots && python3 -c "from PIL import Image; Image.new('RGB',(1600,1000),(40,90,160)).save('shots/made-up-picture.png')"`
3. Run a check, for example `python3 feedback-desktop.py`. Each prints JSON and writes screenshots to `shots/`
   (don't commit those).

Chrome is launched from `/usr/bin/google-chrome` with `--use-fake-ui-for-media-stream --use-fake-device-for-media-stream`
so the voice memo records a test tone.

## What each one checks
| File | Checks |
|---|---|
| pages.py, phone.py | Every page loads with no page errors; nothing wider than the screen; tap targets on a phone |
| topbar.py | The top bar at tablet and phone widths |
| tour.py | The first-visit tour: each arrow points at its button |
| feedback-desktop.py | Request button: open, type, picture, fake-mic memo, send, Sent screen, Esc, Requests page (memo plays as a blob, pictures load), dark mode, top bar at 980/761/390, the tour stop, Abigail's view has no Requests page |
| feedback-widths.py | The top bar at every width 761 to 1301 plus phones, the Sent screen, a phone send with no transcript |
| feedback-phone.py | Phone: long unbroken text doesn't scroll sideways, the in-page picture viewer, a silent microphone stops with a message |

The widest sweep used for 0.9.0 (every 5 px from 320 to 1600, nothing wraps) is in the 18 Dec 2026 notes.
