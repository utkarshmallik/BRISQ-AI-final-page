# Tiles shots/tour2/<page>-<view>-*.png into one contact sheet per page and view.
import glob, sys
from PIL import Image, ImageDraw
for page in ("home", "realtor"):
    for view, cols, w in (("1440", 3, 720), ("390", 6, 300)):
        files = sorted(glob.glob(f"shots/tour2/{page}-{view}-*.png"))
        if not files: continue
        ims = [Image.open(f).convert("RGB") for f in files]
        h = int(ims[0].height * w / ims[0].width)
        rows = (len(ims) + cols - 1) // cols
        sheet = Image.new("RGB", (cols * (w + 10) + 10, rows * (h + 34) + 10), "#888")
        d = ImageDraw.Draw(sheet)
        for i, (f, im) in enumerate(zip(files, ims)):
            x = 10 + (i % cols) * (w + 10); y = 10 + (i // cols) * (h + 34)
            sheet.paste(im.resize((w, h)), (x, y + 24)); d.text((x, y + 6), f.split("-", 2)[2][:-4], fill="black")
        sheet.save(f"shots/tour2-{page}-{view}.png")
        print(f"shots/tour2-{page}-{view}.png", sheet.size)
