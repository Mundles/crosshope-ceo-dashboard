import asyncio
from playwright.async_api import async_playwright
PAGES = ['home', 'today', 'attendance', 'census', 'money', 'board', 'report']
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, timezone_id='America/Chicago', device_scale_factor=1, is_mobile=True, has_touch=True)
        pg = await ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        for name in PAGES:
            await pg.goto('http://localhost:8099/#ceo/' + name); await pg.wait_for_timeout(7000)
            over = await pg.evaluate("() => { const w = document.documentElement.clientWidth; return [...document.querySelectorAll('main *')].filter(e => { const r = e.getBoundingClientRect(); if (!r.width) return false; let p = e; while (p && p !== document.body) { const s = getComputedStyle(p); if (/auto|scroll|hidden/.test(s.overflowX)) return false; p = p.parentElement; } return r.right > w + 1; }).length }")
            small = await pg.evaluate("() => [...document.querySelectorAll('button, a.btn, select, input')].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.height && r.height < 36; }).length")
            await pg.screenshot(path=f'shots/m-{name}.png')
            print(name, 'page errors:', len(errs), '| elements wider than the screen:', over, '| tap targets under 36px:', small)
        await b.close()
asyncio.run(main())
