import sys
from pathlib import Path
from PIL import Image, ImageDraw
view = sys.argv[1]; tag = sys.argv[2] if len(sys.argv) > 2 else ""
fs = sorted(Path("shots/demo").glob(f"{view}{tag}-*.png"))
fs = [f for f in fs if f.stem.startswith(f"{view}{tag}-") and (tag or f.stem.split('-')[1][0].isalpha() and len(f.stem.split('-')[1])==2)]
ims = [Image.open(f).convert("RGB") for f in fs]
tw = 520 if view == "1440" else 240
cols = 4 if view == "1440" else 7
w, h = ims[0].size; th = int(h * tw / w); rows = (len(ims) + cols - 1) // cols
S = Image.new("RGB", (cols * (tw + 6) + 6, rows * (th + 22) + 6), (40, 40, 40)); d = ImageDraw.Draw(S)
for i, (im, f) in enumerate(zip(ims, fs)):
    x = 6 + (i % cols) * (tw + 6); y = 6 + (i // cols) * (th + 22)
    S.paste(im.resize((tw, th)), (x, y + 16)); d.text((x, y), f.stem, fill=(255, 255, 255))
S.save(f"shots/demo-sheet-{view}{tag}.png")
