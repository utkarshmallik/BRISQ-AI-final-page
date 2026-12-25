from pathlib import Path
from PIL import Image, ImageDraw

d = Path("shots/motion")
for name in ("fast", "back", "slow"):
    fs = sorted(d.glob(f"{name}-*.png"))
    if not fs:
        continue
    tw, cols = 280, 9
    ims = [Image.open(f).convert("RGB") for f in fs]
    w, h = ims[0].size
    th = int(h * tw / w)
    rows = (len(ims) + cols - 1) // cols
    S = Image.new("RGB", (cols * (tw + 4) + 4, rows * (th + 18) + 4), (40, 40, 40))
    dr = ImageDraw.Draw(S)
    for i, (im, f) in enumerate(zip(ims, fs)):
        x = 4 + (i % cols) * (tw + 4)
        y = 4 + (i // cols) * (th + 18)
        S.paste(im.resize((tw, th)), (x, y + 14))
        dr.text((x, y), f.stem, fill=(255, 255, 255))
    S.save(d.parent / f"motion-{name}.png")
print("sheets ok")
