"""Draws the Null faction emblem (art/emblems/null.png): a violet ring with a chunk broken out
and the missing pixel floating away from the gap. Run: python3 null-emblem.py (needs Pillow)."""
import math
from PIL import Image, ImageDraw, ImageFilter, ImageChops

S, R, VIOLET, HOT = 1024, 300, (213, 101, 255), (250, 225, 255)
cx = cy = S // 2
a = math.radians(-55)
px, py = cx + (R + 95) * math.cos(a), cy + (R + 95) * math.sin(a)

def draw(width, colour, half):
    im = Image.new('RGB', (S, S))
    d = ImageDraw.Draw(im)
    d.arc([cx - R, cy - R, cx + R, cy + R], start=-35, end=290, fill=colour, width=width)
    d.rectangle([px - half, py - half, px + half, py + half], fill=colour)
    return im

base = draw(70, VIOLET, 29)
out = Image.new('RGB', (S, S), (12, 9, 28))
out = ImageChops.add(out, base.filter(ImageFilter.GaussianBlur(40)))
out = ImageChops.add(out, base.filter(ImageFilter.GaussianBlur(12)))
out = ImageChops.lighter(out, base)
out = ImageChops.lighter(out, draw(18, HOT, 14).filter(ImageFilter.GaussianBlur(3)))
out.save('null.png')
