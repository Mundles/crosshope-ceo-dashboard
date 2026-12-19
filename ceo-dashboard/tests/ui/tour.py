import asyncio, json, sys
from playwright.async_api import async_playwright
CHECK = r"""() => {
  const card = document.querySelector('.tour-card'), hole = document.querySelector('.tour-hole'), arrow = document.querySelector('.tour-arrow');
  if (!card) return { open: false };
  const vw = document.documentElement.clientWidth, vh = innerHeight;
  const c = card.getBoundingClientRect(), side = card.dataset.side, title = card.querySelector('h3').innerText, n = card.querySelector('.tour-n').innerText;
  const out = { open: true, title, n, side, cardInside: c.left >= 0 && c.top >= 0 && c.right <= vw + 0.5 && c.bottom <= vh + 0.5 };
  if (side === 'none') return out;
  const h = hole.getBoundingClientRect(), a = arrow.getBoundingClientRect();
  let tip, along, gap;
  if (side === 'bottom') { tip = { x: (a.left + a.right) / 2, y: a.top }; along = tip.x >= h.left + 2 && tip.x <= h.right - 2; gap = tip.y - h.bottom; }
  if (side === 'top') { tip = { x: (a.left + a.right) / 2, y: a.bottom }; along = tip.x >= h.left + 2 && tip.x <= h.right - 2; gap = h.top - tip.y; }
  if (side === 'right') { tip = { x: a.left, y: (a.top + a.bottom) / 2 }; along = tip.y >= h.top + 2 && tip.y <= h.bottom - 2; gap = tip.x - h.right; }
  if (side === 'left') { tip = { x: a.right, y: (a.top + a.bottom) / 2 }; along = tip.y >= h.top + 2 && tip.y <= h.bottom - 2; gap = h.left - tip.x; }
  const ox = Math.max(0, Math.min(c.right, h.right) - Math.max(c.left, h.left)), oy = Math.max(0, Math.min(c.bottom, h.bottom) - Math.max(c.top, h.top));
  const holeInside = h.top >= -1 && h.bottom <= vh + 1;
  return Object.assign(out, { arrowOnTarget: along, gap: Math.round(gap), arrowNear: gap >= -2 && gap <= 14, overlap: Math.round(ox * oy), holeInside });
}"""
async def run(p, name, w, h, theme, mobile):
    b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    ctx = await b.new_context(viewport={'width': w, 'height': h}, timezone_id='America/Chicago', is_mobile=mobile, has_touch=mobile, color_scheme=theme)
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.goto('http://localhost:8099/#ceo/home'); 
    try: await pg.wait_for_selector('.tour-card', timeout=30000)
    except Exception: print(name, 'TOUR DID NOT START', errs); await b.close(); return False
    ok = True; k = 0
    while True:
        await pg.wait_for_timeout(450)
        r = await pg.evaluate(CHECK)
        vis = await pg.evaluate("""() => { const c = document.querySelector('.tour-card'), a = c && c.querySelector('.tour-arrow'); if (!a || getComputedStyle(a).display === 'none') return null;
          const cr = c.getBoundingClientRect(), ar = a.getBoundingClientRect(), sd = c.dataset.side; const cx = (ar.left + ar.right) / 2, cy = (ar.top + ar.bottom) / 2;
          const pt = sd === 'bottom' ? [cx, cr.top - 3] : sd === 'top' ? [cx, cr.bottom + 3] : sd === 'right' ? [cr.left - 3, cy] : [cr.right + 3, cy];
          const hit = document.elementFromPoint(pt[0], pt[1]); return hit === a; }""")
        if r.get('open'): r['arrowVisible'] = vis
        if not r.get('open'): break
        k += 1
        bad = (not r['cardInside']) or (r['side'] != 'none' and (not r['arrowOnTarget'] or not r.get('arrowVisible') or not r['arrowNear'] or r['overlap'] > 0 or not r['holeInside']))
        ok = ok and not bad
        print(f"{name} {r['n']:>8} {r['side']:<6} {'OK ' if not bad else 'BAD'} {r['title'][:38]:<38} {json.dumps({x: r[x] for x in ('cardInside','arrowOnTarget','arrowVisible','gap','overlap','holeInside') if x in r})}")
        await pg.screenshot(path=f'shots/tour-{name}-{k:02d}.png')
        btn = pg.locator('.tour-card .btn.main'); await btn.click()
    seen = await pg.evaluate("() => localStorage.getItem('ceoDashTourSeen')")
    theme_attr = await pg.evaluate("() => document.documentElement.getAttribute('data-theme')")
    # reload: the tour must not start again; the ? button must start it
    await pg.reload(); await pg.wait_for_timeout(5000)
    again = await pg.evaluate("() => !!document.querySelector('.tour-card')")
    await pg.click('.top .help'); await pg.wait_for_selector('.tour-card', timeout=20000)
    q = await pg.evaluate("() => document.querySelector('.tour-card h3').innerText")
    await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
    closed = await pg.evaluate("() => !document.querySelector('.tour-card')")
    # the theme switch
    other = 'light' if theme == 'dark' else 'dark'
    await pg.click('.top .theme'); await pg.wait_for_timeout(200)
    mb = await pg.evaluate("() => { const m = document.querySelector('.thmenu'), b = document.querySelector('.top .theme'); if (!m) return 'NO MENU'; const r = m.getBoundingClientRect(), br = b.getBoundingClientRect(); return { items: [...m.querySelectorAll('button')].map(x => x.textContent + (x.getAttribute('aria-checked') === 'true' ? '*' : '')), onScreen: r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, below: r.top >= br.bottom, focus: document.activeElement.dataset.v }; }")
    if mb == 'NO MENU' or not mb['onScreen'] or not mb['below'] or mb['focus'] != 'system': ok = False; print(name, 'MENU BAD', mb)
    await pg.screenshot(path=f'shots/menu-{name}.png')
    await pg.click(f'.thmenu button[data-v="{other}"]'); await pg.wait_for_timeout(200)
    t2 = await pg.evaluate("() => [document.documentElement.getAttribute('data-theme'), localStorage.getItem('ceoDashTheme'), document.querySelector('.top .theme').getAttribute('aria-label')]")
    print(f"{name}: steps {k}, seen={seen}, theme at start={theme_attr}, restarted on reload={again}, ? opens='{q}', Esc closes={closed}, menu={mb['items'] if mb != 'NO MENU' else mb}, after picking {other}={t2}, page errors={errs}")
    await b.close()
    return ok and k >= 9 and not again and closed and not errs
async def main():
    async with async_playwright() as p:
        res = []
        for args in [('desk-light', 1300, 900, 'light', False), ('desk-dark', 1300, 900, 'dark', False), ('tablet', 820, 1180, 'light', True), ('phone-light', 390, 844, 'light', True), ('phone-dark', 390, 844, 'dark', True), ('small-phone', 360, 640, 'light', True), ('laptop', 1024, 700, 'light', False)]:
            res.append((args[0], await run(p, *args)))
        print('ALL OK' if all(x for _, x in res) else 'PROBLEMS: ' + str([n for n, x in res if not x]))
asyncio.run(main())
