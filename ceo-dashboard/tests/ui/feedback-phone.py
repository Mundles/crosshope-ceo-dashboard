import asyncio, json
from playwright.async_api import async_playwright
async def main():
    res = {}
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'])
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, timezone_id='America/Chicago', permissions=['microphone'], is_mobile=True, has_touch=True)
        await ctx.add_init_script("try{localStorage.setItem('ceoDashTourSeen','1')}catch(e){}")
        pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8099/#ceo/home'); await pg.wait_for_timeout(5000)
        await pg.click('button.fb'); await pg.wait_for_timeout(1500)
        await pg.fill('#fb-text', 'https://example.com/' + 'a' * 300)
        await pg.set_input_files('input.fb-file', 'shots/made-up-picture.png'); await pg.wait_for_timeout(700)
        await pg.click('text=Record a voice memo'); await pg.wait_for_timeout(3000)
        res['still_recording_after_3s'] = await pg.evaluate("() => /Recording/.test(document.querySelector('.fb-voice').innerText)")
        await pg.click('.fb-voice button:has-text("Stop")'); await pg.wait_for_timeout(600)
        await pg.click('button:has-text("Send to Mendy")'); await pg.wait_for_timeout(3000)
        res['sent'] = await pg.evaluate("() => document.querySelector('.fb-card').innerText")
        await pg.click('.fb-foot button:has-text("Close")')
        await pg.goto('http://localhost:8099/#ceo/requests'); await pg.wait_for_timeout(2500)
        rows = await pg.query_selector_all('.rq-list button, .rq-row'); await rows[0].click(); await pg.wait_for_timeout(2500)
        res['scrollW_390'] = await pg.evaluate("() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]")
        await pg.click('.rq-pic >> nth=0'); await pg.wait_for_timeout(600)
        res['viewer'] = await pg.evaluate("() => { const v = document.querySelector('.rq-view'); return v ? [v.querySelector('img').naturalWidth, document.activeElement.getAttribute('aria-label')] : null }")
        await pg.screenshot(path='shots/16-viewer.png')
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
        res['viewer_closed'] = await pg.evaluate("() => !document.querySelector('.rq-view')")
        # silent mic: override getUserMedia with a silent stream
        await pg.goto('http://localhost:8099/#ceo/home'); await pg.wait_for_timeout(4000)
        await pg.evaluate("""() => { navigator.mediaDevices.getUserMedia = async () => { const c = new AudioContext(); const d = c.createMediaStreamDestination(); return d.stream; }; }""")
        await pg.click('button.fb'); await pg.wait_for_timeout(1200)
        await pg.click('text=Record a voice memo'); await pg.wait_for_timeout(3200)
        res['silent'] = await pg.evaluate("() => [document.querySelector('.fb-msg').textContent, document.querySelector('.fb-voice').innerText]")
        res['errors'] = errs
        await b.close()
    print(json.dumps(res, indent=1))
asyncio.run(main())
