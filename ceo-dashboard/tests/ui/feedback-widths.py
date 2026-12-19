import asyncio, json
from playwright.async_api import async_playwright
async def main():
    res = {}
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'])
        ctx = await b.new_context(viewport={'width': 1280, 'height': 900}, timezone_id='America/Chicago', permissions=['microphone'])
        await ctx.add_init_script("try{localStorage.setItem('ceoDashTourSeen','1')}catch(e){}")
        pg = await ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8099/#ceo/home'); await pg.wait_for_timeout(5000)
        wraps = []
        for w in list(range(761, 1301, 20)) + [431, 500, 600, 700, 760, 390, 360, 320]:
            await pg.set_viewport_size({'width': w, 'height': 800}); await pg.wait_for_timeout(250)
            r = await pg.evaluate("() => { const t = document.querySelector('header.top'); const ys = ['button.theme','button.fb','button.help','button.refresh'].map(s => Math.round(t.querySelector(s).getBoundingClientRect().top)); const fb = t.querySelector('button.fb').getBoundingClientRect(); return { ys, over: document.documentElement.scrollWidth > document.documentElement.clientWidth, fbRight: Math.round(fb.right) } }")
            if len(set(r['ys'])) > 1 or r['over'] or r['fbRight'] > w: wraps.append((w, r))
        res['wraps'] = wraps
        await pg.set_viewport_size({'width': 1280, 'height': 900})
        await pg.click('button.fb'); await pg.wait_for_timeout(1500)
        await pg.fill('#fb-text', 'Second made-up test.'); await pg.click('button:has-text("Send to Mendy")'); await pg.wait_for_timeout(2500)
        res['sent'] = await pg.evaluate("() => document.querySelector('.fb-card').innerText")
        await pg.keyboard.press('Escape')
        await pg.screenshot(path='shots/12-after.png', clip={'x':0,'y':0,'width':1280,'height':80})
        res['title'] = await pg.evaluate("() => document.querySelector('button.refresh').title")
        res['errors'] = errs
        await ctx.close()
        # not-admin preview with no transcript
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, timezone_id='America/Chicago', permissions=['microphone'], is_mobile=True, has_touch=True)
        await ctx.add_init_script("try{localStorage.setItem('ceoDashTourSeen','1')}catch(e){}")
        pg = await ctx.new_page()
        await pg.goto('http://localhost:8098/#ceo/census'); await pg.wait_for_timeout(5000)
        await pg.click('button.fb'); await pg.wait_for_timeout(2000)
        await pg.click('text=Record a voice memo'); await pg.wait_for_timeout(2200); await pg.click('.fb-voice button:has-text("Stop")'); await pg.wait_for_timeout(600)
        await pg.screenshot(path='shots/13-phone-voice.png')
        await pg.click('button:has-text("Send to Mendy")'); await pg.wait_for_timeout(2500)
        res['abi_sent'] = await pg.evaluate("() => document.querySelector('.fb-card').innerText")
        await pg.screenshot(path='shots/14-phone-sent.png')
        await ctx.close(); await b.close()
    print(json.dumps(res, indent=1))
asyncio.run(main())
