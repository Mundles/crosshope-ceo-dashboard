import asyncio
from playwright.async_api import async_playwright
PAGES = ['home', 'today', 'attendance', 'census', 'money', 'board', 'report']
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        for theme, w, h, mob in [('dark', 1300, 900, False), ('dark', 390, 844, True), ('light', 390, 844, True)]:
            ctx = await b.new_context(viewport={'width': w, 'height': h}, timezone_id='America/Chicago', color_scheme=theme, is_mobile=mob, has_touch=mob)
            await ctx.add_init_script("localStorage.setItem('ceoDashTourSeen','1')")
            pg = await ctx.new_page(); errs = []
            pg.on('pageerror', lambda e: errs.append(str(e)))
            for name in PAGES:
                await pg.goto('http://localhost:8099/#ceo/' + name); await pg.wait_for_timeout(6500)
                # low-contrast check: visible text whose color is too close to its background
                bad = await pg.evaluate("""() => { const lum = c => { const m = c.match(/[\\d.]+/g); if (!m) return null; const [r,g,b,a] = m.map(Number); if (a === 0) return null; const f = v => { v/=255; return v <= .03928 ? v/12.92 : Math.pow((v+.055)/1.055, 2.4); }; return .2126*f(r)+.7152*f(g)+.0722*f(b); };
                  const bgOf = e => { while (e) { const c = getComputedStyle(e).backgroundColor; if (c && !/rgba\\(0, 0, 0, 0\\)|transparent/.test(c)) return c; e = e.parentElement; } return 'rgb(255,255,255)'; };
                  const out = []; document.querySelectorAll('main *, .top *, .tabs *').forEach(e => { if (!e.childNodes.length || ![...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) return; const r = e.getBoundingClientRect(); if (!r.width) return; const a = lum(getComputedStyle(e).color), b = lum(bgOf(e)); if (a == null || b == null) return; const cr = (Math.max(a,b)+.05)/(Math.min(a,b)+.05); if (cr < 3) out.push(e.tagName + '.' + e.className + ' "' + e.textContent.trim().slice(0, 30) + '" ' + cr.toFixed(2)); }); return out.slice(0, 8); }""")
                await pg.screenshot(path=f'shots/pg-{theme}-{w}-{name}.png', full_page=False)
                print(theme, w, name, 'low contrast:', bad)
            print(theme, w, 'page errors', errs)
            await ctx.close()
        await b.close()
asyncio.run(main())
