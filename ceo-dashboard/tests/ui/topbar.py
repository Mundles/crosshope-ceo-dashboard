import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        for w,h,mob in [(1440,900,False),(1300,900,False),(1180,820,True),(1133,744,True),(1024,700,False),(900,700,False),(820,1180,True),(761,1000,False),(760,1000,False),(390,844,True),(360,640,True)]:
            c = await b.new_context(viewport={'width':w,'height':h}, is_mobile=mob, has_touch=mob); pg = await c.new_page()
            await pg.add_init_script("localStorage.setItem('ceoDashTourSeen','1')")
            await pg.goto('http://localhost:8099/#ceo/home'); await pg.wait_for_timeout(3500)
            r = await pg.evaluate("""(()=>{const t=document.querySelector('header.top');const kids=[...t.children].filter(e=>e.getClientRects().length);const tops=new Set(kids.map(e=>Math.round(e.getBoundingClientRect().top/10)));return {h:Math.round(t.getBoundingClientRect().height),rows:tops.size,kids:kids.map(e=>(e.className||e.tagName).toString().slice(0,14)+':'+Math.round(e.getBoundingClientRect().width)),cw:document.documentElement.clientWidth}})()""")
            print(w, r); await c.close()
        await b.close()
asyncio.run(main())
