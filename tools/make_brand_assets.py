"""Paymigo Pay app icon + splash: all-black lowercase 'paymigo' wordmark (Poppins ExtraBold, dotless i)
with a red #E4202C dot, on plain white. No bars. Renderer mirrors /workspace/paymigo-brand-kit/_build.py."""
import math
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

FONT_EB = "/usr/share/fonts/truetype/sand-box/google/Poppins/Poppins-ExtraBold.ttf"
BLACK, RED, WHITE = (17, 17, 17, 255), (0xE4, 0x20, 0x2C, 255), (255, 255, 255, 255)
WORD = "paymıgo"
OUT = Path(__file__).resolve().parent.parent / "resources"

def trim(im, pad=0):
    bb = im.getbbox(); im = im.crop(bb)
    if pad:
        c = Image.new("RGBA", (im.width + 2 * pad, im.height + 2 * pad), (0, 0, 0, 0)); c.paste(im, (pad, pad), im); im = c
    return im

def wordmark(size, fill=BLACK, dot=RED, tracking=-0.03):
    f = ImageFont.truetype(FONT_EB, size); track = tracking * size
    xs, advs, x = [], [], 0.0
    for ch in WORD:
        xs.append(x); a = f.getlength(ch); advs.append(a); x += a + track
    total = x - track; bbox_i = f.getbbox("ı"); pad_top = int(0.24 * size); pad = max(8, int(0.08 * size))
    asc, desc = f.getmetrics()
    c = Image.new("RGBA", (int(math.ceil(total)) + pad * 2, pad_top + asc + desc + pad), (0, 0, 0, 0)); d = ImageDraw.Draw(c)
    for ch, cx in zip(WORD, xs): d.text((pad + cx, pad_top), ch, font=f, fill=fill)
    i = WORD.index("ı"); icx = pad + xs[i] + advs[i] / 2; stem_top = pad_top + bbox_i[1]
    dd = 0.28 * size; top = stem_top - 0.055 * size - dd
    d.ellipse([icx - dd / 2, top, icx + dd / 2, top + dd], fill=dot)
    return trim(c, 2)

def on_white(w, h, width_frac, transparent=False):
    wm = wordmark(600)
    tw = int(w * width_frac); th = int(wm.height * tw / wm.width)
    wm = wm.resize((tw, th), Image.LANCZOS)
    bg = Image.new("RGBA", (w, h), (0, 0, 0, 0) if transparent else WHITE)
    bg.paste(wm, ((w - tw) // 2, (h - th) // 2), wm)
    return bg

OUT.mkdir(exist_ok=True)
on_white(1024, 1024, 0.78).convert("RGB").save(OUT / "icon-only.png")            # iOS (no alpha allowed)
on_white(1024, 1024, 0.56, transparent=True).save(OUT / "icon-foreground.png")    # Android adaptive (safe zone)
Image.new("RGB", (1024, 1024), WHITE).save(OUT / "icon-background.png")
on_white(2732, 2732, 0.30).convert("RGB").save(OUT / "splash.png")
on_white(2732, 2732, 0.30).convert("RGB").save(OUT / "splash-dark.png")           # keep white in dark mode too (brand ask)
wordmark(600).save(OUT / "wordmark.png")
print("ok", sorted(p.name for p in OUT.iterdir()))
