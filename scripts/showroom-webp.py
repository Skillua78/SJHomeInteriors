"""
Make smaller WebP copies of the showroom photos for the home page slideshow.

For every public/showroom/<name>.jpg this writes <name>-800.webp, <name>-1200.webp and
<name>-1600.webp next to it (never wider than the original). The slideshow picks the
size that fits the screen; the .jpg stays for link previews and older browsers.

Run after adding a photo to public/showroom:  python scripts/showroom-webp.py
Needs Pillow (pip install pillow).
"""
import glob
import os

from PIL import Image, ImageOps

WIDTHS = (800, 1200, 1600)
FOLDER = os.path.join(os.path.dirname(__file__), '..', 'public', 'showroom')

for path in sorted(glob.glob(os.path.join(FOLDER, '*.jpg'))):
    base = os.path.splitext(path)[0]
    image = ImageOps.exif_transpose(Image.open(path)).convert('RGB')
    for width in WIDTHS:
        copy = image.copy()
        if copy.width > width:
            copy = copy.resize((width, round(copy.height * width / copy.width)), Image.LANCZOS)
        out = f'{base}-{width}.webp'
        copy.save(out, 'WEBP', quality=74, method=6)
        print(f'{os.path.basename(out)}: {copy.width}x{copy.height}, {os.path.getsize(out) // 1024} KB')
