"""Generate app icons with Pillow (python3 -m pip install Pillow).

Draw directly into RGB images: no SVG converter, gradients or transparency.
The SVG sources mirror the raster design for editing and browser favicons.
"""
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
ICONS = ROOT / 'public' / 'icons'
BG = '#303446'
BLUE = '#47bfff'
LIGHT = '#a4dcff'


def svg(scale=1):
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <rect width="512" height="512" fill="{BG}"/>
  <g transform="translate(256 256) scale({scale}) translate(-256 -256)">
    <rect x="84" y="240" width="344" height="32" rx="16" fill="{LIGHT}"/>
    <g fill="{BLUE}">
      <rect x="126" y="148" width="52" height="216" rx="20"/>
      <rect x="334" y="148" width="52" height="216" rx="20"/>
    </g>
    <g fill="{LIGHT}">
      <rect x="76" y="190" width="34" height="132" rx="14"/>
      <rect x="402" y="190" width="34" height="132" rx="14"/>
    </g>
  </g>
</svg>
'''


def render(size, scale=1):
    # Supersampling keeps edges crisp even at home-screen sizes.
    factor = 4
    image = Image.new('RGB', (size * factor, size * factor), BG)
    draw = ImageDraw.Draw(image)

    def rect(box, radius, fill):
        coords = [((v - 256) * scale + 256) * size * factor / 512 for v in box]
        draw.rounded_rectangle(coords, radius=radius * scale * size * factor / 512, fill=fill)

    rect((84, 240, 428, 272), 16, LIGHT)
    rect((126, 148, 178, 364), 20, BLUE)
    rect((334, 148, 386, 364), 20, BLUE)
    rect((76, 190, 110, 322), 14, LIGHT)
    rect((402, 190, 436, 322), 14, LIGHT)
    return image.resize((size, size), Image.Resampling.LANCZOS)


if __name__ == '__main__':
    ICONS.mkdir(exist_ok=True)
    for name, size, scale in [
        ('pwa-192.png', 192, 1),
        ('pwa-512.png', 512, 1),
        ('pwa-maskable-192.png', 192, 0.85),
        ('pwa-maskable-512.png', 512, 0.85),
        ('apple-touch-icon.png', 180, 1),
        ('apple-touch-icon-v2.png', 180, 1),
    ]:
        image = render(size, scale)
        image.save(ICONS / name)
        # Fail instead of silently shipping a blank or black image again.
        assert image.mode == 'RGB'
        assert image.getpixel((size // 2, size // 2)) == (164, 220, 255)
        assert image.getpixel((0, 0)) == (48, 52, 70)
        bright = sum(1 for r, g, b in image.getdata() if b > 200 and g > 150)
        assert bright > size * size * 0.05, name
        print(f'{name}: {size}x{size}, RGB, colors verified')
    render(256).save(ICONS / 'favicon.ico', sizes=[(16, 16), (32, 32), (48, 48), (64, 64)])
    (ICONS / 'pwa-icon.svg').write_text(svg())
    (ICONS / 'maskable-icon.svg').write_text(svg(0.85))
    (ROOT / 'public' / 'favicon.svg').write_text(svg())
