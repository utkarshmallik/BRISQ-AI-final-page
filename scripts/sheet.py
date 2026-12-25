# Builds contact sheets from shots/hero-*.png for quick review.
import sys
from pathlib import Path
from PIL import Image, ImageDraw

shots = Path("shots")
pcts = ["000", "025", "050", "075", "090", "100"]

def sheet(view, cols, thumb_w, out):
    files = [shots / f"hero-{view}-{p}.png" for p in pcts if (shots / f"hero-{view}-{p}.png").exists()]
    if not files:
        return
    ims = [Image.open(f).convert("RGB") for f in files]
    w, h = ims[0].size
    th = int(h * thumb_w / w)
    rows = (len(ims) + cols - 1) // cols
    S = Image.new("RGB", (cols * thumb_w + (cols + 1) * 8, rows * (th + 26) + 8), (40, 40, 40))
    d = ImageDraw.Draw(S)
    for i, (im, f) in enumerate(zip(ims, files)):
        x = 8 + (i % cols) * (thumb_w + 8)
        y = 8 + (i // cols) * (th + 26)
        S.paste(im.resize((thumb_w, th), Image.LANCZOS), (x, y + 18))
        d.text((x, y + 2), f.stem, fill=(255, 255, 255))
    S.save(out)

sheet("1440", 2, 720, shots / "sheet-1440.png")
sheet("390", 6, 260, shots / "sheet-390.png")
print("ok")
