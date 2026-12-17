# CrossHope CEO Dashboard app icon (0.5.2, 17 Dec 2026): the logo's lens-flare star (thin long rays, soft periwinkle glow, faint rings,
# a small second flare up and to the right) in white and periwinkle on the dashboard's navy (#1E3557).
import cairosvg, sys, os, re
# Run from the repo: python3 ceo-dashboard/assets/make_icons.py  (needs: pip install cairosvg)
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '..', '..', 'web', 'icons')
os.makedirs(OUT, exist_ok=True)
def svg(small=False):
    t = 26 if small else 9          # half-thickness of each ray at the middle
    glow = 0.70 if small else 0.55
    rings = '' if small else '''
  <circle cx="256" cy="256" r="118" fill="none" stroke="#C9D6F5" stroke-opacity=".22" stroke-width="3"/>
  <circle cx="256" cy="256" r="150" fill="none" stroke="#C9D6F5" stroke-opacity=".10" stroke-width="2"/>
  <circle cx="338" cy="176" r="30" fill="url(#g2)"/>
  <circle cx="338" cy="176" r="38" fill="none" stroke="#DCE5FA" stroke-opacity=".22" stroke-width="3"/>
  <circle cx="338" cy="176" r="5" fill="#FFFFFF" fill-opacity=".8"/>'''
    reach = 236 if small else 222
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#25426E"/><stop offset=".55" stop-color="#1E3557"/><stop offset="1" stop-color="#172A46"/></linearGradient>
    <radialGradient id="glow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#B7C8F4" stop-opacity="{glow}"/><stop offset=".45" stop-color="#7D97DC" stop-opacity=".28"/><stop offset="1" stop-color="#5B78C8" stop-opacity="0"/></radialGradient>
    <radialGradient id="core" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".35" stop-color="#FFFFFF" stop-opacity=".85"/><stop offset="1" stop-color="#C9D6F5" stop-opacity="0"/></radialGradient>
    <radialGradient id="g2" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#DCE5FA" stop-opacity=".7"/><stop offset="1" stop-color="#9DB2EA" stop-opacity="0"/></radialGradient>
    <linearGradient id="h" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#C9D6F5" stop-opacity="0"/><stop offset=".5" stop-color="#FFFFFF"/><stop offset="1" stop-color="#C9D6F5" stop-opacity="0"/></linearGradient>
    <linearGradient id="v" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C9D6F5" stop-opacity="0"/><stop offset=".5" stop-color="#FFFFFF"/><stop offset="1" stop-color="#C9D6F5" stop-opacity="0"/></linearGradient>
  </defs>
  <rect width="512" height="512" fill="url(#bg)"/>
  <circle cx="256" cy="256" r="{170 if small else 160}" fill="url(#glow)"/>{rings}
  <path d="M{256-reach} 256 Q256 {256-t} {256+reach} 256 Q256 {256+t} {256-reach} 256Z" fill="url(#h)"/>
  <path d="M256 {256-reach} Q{256-t} 256 256 {256+reach} Q{256+t} 256 256 {256-reach}Z" fill="url(#v)"/>
  <circle cx="256" cy="256" r="{58 if small else 46}" fill="url(#core)"/>
</svg>'''
open(os.path.join(HERE, 'app-icon.svg'), 'w').write(svg())
# The small one (thicker rays, no rings) is the browser-tab icon; build.js puts it in the dashboard, minified.
open(os.path.join(HERE, 'app-icon-small.svg'), 'w').write(re.sub(r'>\s+<', '><', svg(True)).strip() + '\n')
open(os.path.join(OUT, 'favicon.svg'), 'w').write(re.sub(r'>\s+<', '><', svg(True)).strip() + '\n')
for name, size, small in [('icon-512.png',512,False),('icon-192.png',192,False),('apple-touch-icon.png',180,False),('favicon.png',64,True),('favicon-32.png',32,True)]:
    cairosvg.svg2png(bytestring=(svg(small)).encode(), write_to=os.path.join(OUT, name), output_width=size, output_height=size)
print('ok')
