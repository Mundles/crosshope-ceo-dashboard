import asyncio, json
from playwright.async_api import async_playwright
OUT = 'shots/'
JS_BAR = """() => { const b = document.querySelector('header.top'); const btns = [...b.querySelectorAll('button')].map(x => ({ l: x.getAttribute('aria-label') || x.textContent.trim(), cls: x.className, r: x.getBoundingClientRect().toJSON() })); return { w: document.documentElement.clientWidth, scrollW: document.documentElement.scrollWidth, btns } }"""
async def main():
    res = {}
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'])
        # ---- desktop, Mendy (admin) ----
        ctx = await b.new_context(viewport={'width': 1280, 'height': 900}, timezone_id='America/Chicago', permissions=['microphone'])
        await ctx.add_init_script("try{localStorage.setItem('ceoDashTourSeen','1')}catch(e){}")
        pg = await ctx.new_page(); errs = []; cons = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: cons.append(m.type + ': ' + m.text) if m.type in ('error',) else None)
        await pg.goto('http://localhost:8099/#ceo/attendance'); await pg.wait_for_timeout(6000)
        res['bar_1280'] = await pg.evaluate(JS_BAR)
        res['nav'] = await pg.evaluate("() => [...document.querySelectorAll('nav.tabs a, nav.tabs button, .nav a')].map(a => a.textContent.trim()).filter(Boolean)")
        await pg.screenshot(path=OUT + '01-top-1280.png', clip={'x': 0, 'y': 0, 'width': 1280, 'height': 120})
        await pg.click('button.fb'); await pg.wait_for_timeout(2500)
        await pg.screenshot(path=OUT + '02-open-1280.png')
        res['inert'] = await pg.evaluate("() => !!document.querySelector('header.top').inert")
        res['page_pic'] = await pg.evaluate("() => { const i = document.querySelector('.fb-pageimg'); return i ? [i.naturalWidth, i.naturalHeight] : (document.querySelector('.fb-page') || {}).textContent }")
        await pg.click('.fb-kind button:nth-child(2)')
        await pg.fill('#fb-text', 'Made-up test: the census number on Attendance looks off for last Tuesday.')
        await pg.set_input_files('input.fb-file', 'shots/made-up-picture.png'); await pg.wait_for_timeout(800)
        await pg.click('text=Record a voice memo'); await pg.wait_for_timeout(3200)
        await pg.screenshot(path=OUT + '03-recording.png')
        await pg.click('.fb-voice button:has-text("Stop")'); await pg.wait_for_timeout(800)
        res['voice'] = await pg.evaluate("() => (document.querySelector('.fb-voice .fb-clock') || {}).textContent")
        res['thumbs'] = await pg.evaluate("() => document.querySelectorAll('.fb-thumb img').length")
        await pg.screenshot(path=OUT + '04-ready.png')
        await pg.click('button:has-text("Send to Mendy")'); await pg.wait_for_timeout(4000)
        res['sent'] = await pg.evaluate("() => (document.querySelector('.fb-card') || {}).innerText")
        await pg.screenshot(path=OUT + '05-sent.png')
        await pg.click('.fb-foot button:has-text("Close")'); await pg.wait_for_timeout(300)
        res['closed'] = await pg.evaluate("() => !document.querySelector('.fb-wrap') && !document.querySelector('header.top').inert")
        # Esc closes
        await pg.click('button.fb'); await pg.wait_for_timeout(600); await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
        res['esc'] = await pg.evaluate("() => !document.querySelector('.fb-wrap')")
        # Requests page
        await pg.goto('http://localhost:8099/#ceo/requests'); await pg.wait_for_timeout(2500)
        await pg.screenshot(path=OUT + '06-requests.png', full_page=True)
        rows = await pg.query_selector_all('.rq-row, .rq-list button, .rq-list a')
        res['rq_rows'] = len(rows)
        if rows: await rows[0].click(); await pg.wait_for_timeout(2500)
        res['rq_detail'] = await pg.evaluate("() => { const a = document.querySelector('audio'); const imgs = [...document.querySelectorAll('.rq-pics img')]; return { audioSrc: a ? a.src.slice(0, 5) : null, imgs: imgs.map(i => i.naturalWidth), text: (document.querySelector('.rq-quote') || {}).textContent } }")
        await pg.screenshot(path=OUT + '07-request-detail.png', full_page=True)
        # dark mode
        await pg.evaluate("() => { document.documentElement.setAttribute('data-theme','dark') }")
        await pg.goto('http://localhost:8099/#ceo/home'); await pg.wait_for_timeout(4000)
        await pg.evaluate("() => document.documentElement.setAttribute('data-theme','dark')")
        await pg.click('button.fb'); await pg.wait_for_timeout(2500)
        await pg.screenshot(path=OUT + '08-dark.png')
        await pg.keyboard.press('Escape')
        # widths
        for w in (980, 761, 390):
            await pg.set_viewport_size({'width': w, 'height': 844}); await pg.wait_for_timeout(700)
            res['bar_%d' % w] = await pg.evaluate(JS_BAR)
            await pg.screenshot(path=OUT + '09-top-%d.png' % w, clip={'x': 0, 'y': 0, 'width': w, 'height': 140})
        await pg.click('button.fb'); await pg.wait_for_timeout(2500)
        await pg.screenshot(path=OUT + '10-phone-open.png')
        res['phone_card'] = await pg.evaluate("() => document.querySelector('.fb-card').getBoundingClientRect().toJSON()")
        await pg.keyboard.press('Escape')
        # tour stop
        await pg.set_viewport_size({'width': 1280, 'height': 900}); await pg.evaluate("() => document.documentElement.setAttribute('data-theme','light')")
        await pg.click('header.top button[aria-label*="tour" i], header.top button.help, header.top button[aria-label*="help" i]'); await pg.wait_for_timeout(800)
        for i in range(25):
            t = await pg.evaluate("() => (document.querySelector('.tour-card, [class*=tour] h3, [class*=tour] h2') || {}).textContent || ''")
            if 'Ask for a change' in t: break
            nxt = await pg.query_selector('button:has-text("Next")')
            if not nxt: break
            await nxt.click(); await pg.wait_for_timeout(500)
        res['tour'] = await pg.evaluate("() => { const fb = document.querySelector('button.fb').getBoundingClientRect(); const arrow = document.querySelector('.tour-arrow, [class*=tour-arrow], [class*=arrow]'); const ring = document.querySelector('.tour-ring, [class*=tour-hole], [class*=spot]'); return { fb: fb.toJSON(), arrow: arrow ? arrow.getBoundingClientRect().toJSON() : null, ring: ring ? ring.getBoundingClientRect().toJSON() : null, card: ((document.querySelector('[class*=tour]') || {}).innerText || '').slice(0, 200) } }")
        await pg.screenshot(path=OUT + '11-tour.png')
        res['errors'] = errs; res['console'] = cons
        await ctx.close()
        # ---- Abigail (not admin) ----
        ctx = await b.new_context(viewport={'width': 1280, 'height': 900}, timezone_id='America/Chicago')
        await ctx.add_init_script("try{localStorage.setItem('ceoDashTourSeen','1')}catch(e){}")
        pg = await ctx.new_page()
        await pg.goto('http://localhost:8098/#ceo/requests'); await pg.wait_for_timeout(4000)
        res['abi_hash'] = await pg.evaluate("() => location.hash")
        res['abi_nav_has_requests'] = await pg.evaluate("() => /Requests/.test((document.querySelector('nav') || document.body).innerText)")
        res['abi_storage'] = await pg.evaluate("() => [Object.keys(localStorage), Object.keys(sessionStorage)]")
        await ctx.close(); await b.close()
    print(json.dumps(res, indent=1)[:9000])
asyncio.run(main())
