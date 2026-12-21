"""Build the flat option-B logo asset set into brand-assets/ (not wired into the site).
SVGs are written directly; PNGs are rendered by headless Edge, ICO packed by Pillow."""
import os, subprocess, sys, tempfile
from PIL import Image

OUT = sys.argv[1]
EDGE = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
os.makedirs(OUT, exist_ok=True)

PAPER = "#fbfaf3"
NIGHT = "#0a111e"
LIGHT = dict(a="#0A2F5C", b="#1A72B0", c="#2B4596", dash="#1A72B0", dot="#2B4596")
DARK = dict(a="#D6E6F7", b="#7DB7E8", c="#93A4E6", dash="#4E9DE2", dot="#7088DC")

LOOP = "M16 3 L10 3 A7 7 0 0 0 3 10 L3 22 A7 7 0 0 0 10 29 L22 29 A7 7 0 0 0 29 22 L29 16"
RUN = "M16 3 L22 3 A7 7 0 0 1 29 10 L29 16"


def mark(p, sid):
    # same geometry as react-app/public/autonoma-mark.svg; gradient in user space so it
    # sits identically at every size
    return f'''<defs>
    <linearGradient id="g{sid}" gradientUnits="userSpaceOnUse" x1="3" y1="29" x2="29" y2="3">
      <stop offset="0" stop-color="{p['a']}"/><stop offset=".6" stop-color="{p['b']}"/><stop offset="1" stop-color="{p['c']}"/>
    </linearGradient>
    <mask id="k{sid}" maskUnits="userSpaceOnUse" x="0" y="0" width="32" height="32">
      <rect width="32" height="32" fill="#fff"/><circle cx="26.95" cy="5.05" r="4.5" fill="#000"/>
    </mask>
  </defs>
  <g mask="url(#k{sid})" fill="none" stroke-width="3" stroke-linecap="butt">
    <path d="{LOOP}" stroke="url(#g{sid})"/>
    <path d="{RUN}" stroke="{p['dash']}" stroke-dasharray="3 2.75"/>
  </g>
  <circle cx="26.95" cy="5.05" r="3" fill="{p['dot']}"/>'''


def svg(body, vb="0 0 32 32", w=32, h=32, title="Autonoma Solutions"):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" width="{w}" height="{h}">\n'
            f'  <title>{title}</title>\n  {body}\n</svg>\n')


def on_tile(p, fill, scale, rx):
    tile = f'<rect width="32" height="32" rx="{rx}" fill="{fill}"/>' if fill else ""
    return f'{tile}\n  <g transform="translate(16 16) scale({scale}) translate(-16 -16)">\n  {mark(p, "t")}\n  </g>'


files = {
    "autonoma-mark.svg": svg(mark(LIGHT, ""), w=256, h=256, title="Autonoma Solutions — mark (light grounds)"),
    "autonoma-mark-dark.svg": svg(mark(DARK, ""), w=256, h=256, title="Autonoma Solutions — mark (dark grounds)"),
    "favicon.svg": svg(on_tile(LIGHT, PAPER, .86, 6)),
}
# render-only sources (not shipped)
render = {
    "icon-512.png": (svg(on_tile(LIGHT, PAPER, .86, 6)), 512, 512),
    "icon-192.png": (svg(on_tile(LIGHT, PAPER, .86, 6)), 192, 192),
    "icon-512-maskable.png": (svg(on_tile(LIGHT, PAPER, .62, 0)), 512, 512),  # mark inside the 80% safe circle
    "apple-touch-icon.png": (svg(on_tile(LIGHT, PAPER, .72, 0)), 180, 180),   # iOS rounds the corners itself
    "_ico.png": (svg(on_tile(LIGHT, PAPER, .86, 6)), 256, 256),
    "og-image.png": (svg(f'<rect width="1200" height="630" fill="{NIGHT}"/>\n  '
                         f'<g transform="translate(450 165) scale(9.375)">{mark(DARK, "o")}</g>',
                         vb="0 0 1200 630", w=1200, h=630), 1200, 630),
}

for name, text in files.items():
    with open(os.path.join(OUT, name), "w", encoding="utf-8", newline="\n") as f:
        f.write(text)

tmp = tempfile.mkdtemp()
for name, (text, w, h) in render.items():
    html = os.path.join(tmp, name + ".html")
    # headless Edge won't open a window under ~500px: render big, Lanczos down
    k = -(-1024 // w) if w < 1024 else 1
    size = 'width="%d" height="%d"' % (w, h)
    import re
    body = re.sub(r'width="\d+" height="\d+"', 'width="%d" height="%d" style="display:block"' % (w * k, h * k), text, count=1)
    with open(html, "w", encoding="utf-8") as f:
        f.write('<html><body style="margin:0;background:transparent">' + body + '</body></html>')
    dst = os.path.join(OUT, name)
    subprocess.run([EDGE, "--headless=new", "--user-data-dir=" + os.path.join(tmp, "prof"), "--disable-gpu", "--hide-scrollbars",
                    "--force-device-scale-factor=1", "--default-background-color=00000000",
                    f"--window-size={w * k},{h * k}", f"--screenshot={dst}", "file:///" + html.replace("\\", "/")],
                   check=True, capture_output=True)
    im = Image.open(dst)
    assert im.size == (w * k, h * k), (name, im.size)
    if k > 1:
        im.resize((w, h), Image.LANCZOS).save(dst)

# full-bleed ones carry no alpha, like the current set
for name in ("apple-touch-icon.png", "icon-512-maskable.png", "og-image.png"):
    pth = os.path.join(OUT, name)
    Image.open(pth).convert("RGB").save(pth, optimize=True)
for name in ("icon-512.png", "icon-192.png"):
    pth = os.path.join(OUT, name)
    Image.open(pth).save(pth, optimize=True)

ico_src = os.path.join(OUT, "_ico.png")
Image.open(ico_src).save(os.path.join(OUT, "favicon.ico"), sizes=[(16, 16), (32, 32), (48, 48)])
os.remove(ico_src)
print("\n".join(sorted(os.listdir(OUT))))
