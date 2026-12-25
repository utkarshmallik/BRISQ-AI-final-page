"""Contact sheet for section screenshots. usage: python scripts/section_sheet.py <name> [tag]"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw

name = sys.argv[1]
tag = sys.argv[2] if len(sys.argv) > 2 else ""
rows = []
for view, tw, cols in (("1440", 470, 3), ("390", 200, 7)):
    fs = sorted(Path("shots/sections").glob(f"{name}-{view}{tag}-[0-9]*.png"))
    if fs:
        rows.append((view, tw, cols, fs))
blocks = []
for view, tw, cols, fs in rows:
    ims = [Image.open(f).convert("RGB") for f in fs]
    w, h = ims[0].size
    th = int(h * tw / w)
    r = (len(ims) + cols - 1) // cols
    S = Image.new("RGB", (cols * (tw + 8) + 8, r * (th + 24) + 8), (34, 34, 34))
    d = ImageDraw.Draw(S)
    for i, (im, f) in enumerate(zip(ims, fs)):
        x = 8 + (i % cols) * (tw + 8)
        y = 8 + (i // cols) * (th + 24)
        d.text((x, y), f.stem, fill=(230, 230, 230))
        S.paste(im.resize((tw, th)), (x, y + 16))
    blocks.append(S)
W = max(b.width for b in blocks)
H = sum(b.height for b in blocks)
out = Image.new("RGB", (W, H), (34, 34, 34))
y = 0
for b in blocks:
    out.paste(b, (0, y))
    y += b.height
out.save(f"shots/{name}{tag}-sheet.png")
