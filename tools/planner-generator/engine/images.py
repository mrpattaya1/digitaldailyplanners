"""Listing images: hero cover + 3 'look inside' previews per product (1600×1600 WebP)."""
from __future__ import annotations

import json
import os
import subprocess
import sys
import zipfile
from concurrent.futures import ThreadPoolExecutor

from PIL import Image, ImageDraw, ImageFilter, ImageFont

sys.path.insert(0, os.path.dirname(__file__))
from ddp import THEMES  # noqa: E402

BASE = os.path.join(os.path.dirname(__file__), "..")
OUT = os.path.join(BASE, "out")
F = os.path.join(BASE, "fonts")
S = 1600


def font(name, size):
    return ImageFont.truetype(os.path.join(F, name), size)


def page_img(pdf, page, height):
    tmp = f"/tmp/imgs/{abs(hash((pdf, page, height)))}"
    os.makedirs("/tmp/imgs", exist_ok=True)
    subprocess.run(["pdftoppm", "-f", str(page), "-l", str(page), "-scale-to-y", str(height), "-scale-to-x", "-1",
                    "-png", "-singlefile", pdf, tmp], check=True)
    return Image.open(tmp + ".png").convert("RGB")


def rounded(im, r):
    mask = Image.new("L", im.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, im.width - 1, im.height - 1], r, fill=255)
    out = Image.new("RGBA", im.size)
    out.paste(im, (0, 0), mask)
    return out


def device(screen: Image.Image, bezel=26, radius=48):
    """Tablet mockup around a page image, with soft shadow. Returns RGBA."""
    w, h = screen.width + bezel * 2, screen.height + bezel * 2
    pad = 60
    canvas = Image.new("RGBA", (w + pad * 2, h + pad * 2), (0, 0, 0, 0))
    shadow = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    ImageDraw.Draw(shadow).rounded_rectangle([pad, pad + 18, pad + w, pad + h + 18], radius, fill=(0, 0, 0, 90))
    shadow = shadow.filter(ImageFilter.GaussianBlur(26))
    canvas.alpha_composite(shadow)
    body = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    ImageDraw.Draw(body).rounded_rectangle([0, 0, w - 1, h - 1], radius, fill=(28, 27, 30, 255))
    body.alpha_composite(rounded(screen, max(8, radius - bezel)), (bezel, bezel))
    canvas.alpha_composite(body, (pad, pad))
    return canvas


def chip_row(draw, cx, y, labels, fill, ink, fnt):
    widths = [draw.textlength(lb, font=fnt) + 56 for lb in labels]
    total = sum(widths) + 20 * (len(labels) - 1)
    x = cx - total / 2
    for lb, w in zip(labels, widths):
        draw.rounded_rectangle([x, y, x + w, y + 66], 33, fill=fill)
        draw.text((x + w / 2, y + 33), lb, font=fnt, fill=ink, anchor="mm")
        x += w + 20


def hx(s):
    s = s.lstrip("#")
    return tuple(int(s[i:i + 2], 16) for i in (0, 2, 4))


def base_canvas(theme):
    t = THEMES[theme]
    bg = hx(t.bg)
    im = Image.new("RGBA", (S, S), bg + (255,))
    d = ImageDraw.Draw(im)
    # soft decorative blobs in tab colors
    for i, (x, y, r) in enumerate([(1380, 220, 300), (160, 1420, 340), (1450, 1450, 200)]):
        blob = Image.new("RGBA", (S, S), hx(t.tabs[(i * 4) % 12]) + (0,))
        ImageDraw.Draw(blob).ellipse([x - r, y - r, x + r, y + r], fill=hx(t.tabs[(i * 4) % 12]) + (110,))
        im.alpha_composite(blob.filter(ImageFilter.GaussianBlur(60)))
    return im, d, t


def headline(im, t, title, sub, y=110):
    d = ImageDraw.Draw(im)
    ink = hx(t.ink) if not t.dark else (242, 237, 230)
    size = 112
    f1 = font("Fraunces-SemiBold.ttf", size)
    while d.textlength(title, font=f1) > S - 180:
        size -= 4
        f1 = font("Fraunces-SemiBold.ttf", size)
    d.text((S / 2, y), title, font=f1, fill=ink, anchor="mt")
    d.text((S / 2, y + size + 28), sub, font=font("DMSans-SemiBold.ttf", 46), fill=hx(t.accent), anchor="mt")


def footer_chips(im, t, labels):
    d = ImageDraw.Draw(im)
    fill = (255, 255, 255) if not t.dark else (45, 42, 50)
    ink = hx(t.ink) if not t.dark else (242, 237, 230)
    chip_row(d, S / 2, S - 140, labels, fill, ink, font("DMSans-SemiBold.ttf", 34))


def chips_for(item):
    c = []
    if item["hyperlinked"]:
        c.append("Hyperlinked")
    if item["category"] == "stickers":
        c.append("Transparent PNG")
    elif item["slug"].startswith("printable"):
        c.append("A5 + US Letter")
    else:
        c.append("GoodNotes · Notability · Samsung Notes")
    c.append("Free" if item["price"] == 0 else "Instant download")
    return c


def hero(item, pdf):
    im, d, t = base_canvas(item["theme"])
    land = item.get("orientation") == "landscape"
    h_front = 760 if not land else 600
    front = device(page_img(pdf, 1, h_front))
    back = device(page_img(pdf, item["picks"][0], h_front))
    back = back.rotate(7 if not land else 5, resample=Image.BICUBIC, expand=True)
    cy = 400
    if land:
        im.alpha_composite(back, (int(S / 2 - back.width / 2 + 150), cy - 10))
        im.alpha_composite(front, (int(S / 2 - front.width / 2 - 110), cy + 120))
    else:
        im.alpha_composite(back, (int(S / 2 - back.width / 2 + 230), cy - 20))
        im.alpha_composite(front, (int(S / 2 - front.width / 2 - 150), cy + 10))
    headline(im, t, item["headline"], item["sub"])
    footer_chips(im, t, chips_for(item))
    return im


def inside(item, pdf, page, caption, n):
    im, d, t = base_canvas(item["theme"])
    land = item.get("orientation") == "landscape"
    if item["slug"].startswith("printable"):
        land = False
    h = 1060 if not land else 820
    dev = device(page_img(pdf, page, h))
    im.alpha_composite(dev, (int(S / 2 - dev.width / 2), 330 if not land else 420))
    headline(im, t, caption, item["headline"], y=90)
    d = ImageDraw.Draw(im)
    d.text((S - 70, S - 60), f"{n}/4", font=font("DMSans-SemiBold.ttf", 30), fill=hx(t.muted), anchor="rs")
    return im


def washi_hero(item, png_dir):
    im, d, t = base_canvas(item["theme"])
    import random
    rnd = random.Random(3)
    g = lambda sub: sorted(os.path.join(png_dir, sub, f) for f in os.listdir(os.path.join(png_dir, sub)))  # noqa: E731
    washi = g("washi")
    # 7 tape strips stacked across the middle, gently rotated
    for k, f in enumerate(washi[::11][:7]):
        st = Image.open(f).convert("RGBA")
        st = st.resize((1000, int(st.height * 1000 / st.width)))
        st = st.rotate(rnd.uniform(-7, 7), resample=Image.BICUBIC, expand=True)
        im.alpha_composite(st, (int(S / 2 - st.width / 2 + rnd.uniform(-120, 120)), 360 + k * 92))
    deco = [(g("polaroids")[1], 300, (110, 1040)), (g("torn-notes")[3], 330, (1170, 1030)),
            (g("paper-clips")[2], 220, (470, 1080)), (g("tape-corners")[0], 220, (1290, 330)),
            (g("highlights")[4], 420, (600, 1180))]
    for f, size, pos in deco:
        st = Image.open(f).convert("RGBA")
        st.thumbnail((size, size))
        im.alpha_composite(st, pos)
    for k, f in enumerate([x for x in g("doodles") if x.endswith("-1.png")][:8]):
        st = Image.open(f).convert("RGBA")
        st.thumbnail((150, 150))
        im.alpha_composite(st, (120 + (k % 4) * 120 if k < 4 else 1000 + (k % 4) * 120 - 480 + 480, 250 if k < 4 else 1000 - 90 + 0 if False else 260))
    headline(im, t, item["headline"], item["sub"])
    footer_chips(im, t, chips_for(item))
    return im


def sticker_hero(item, png_dir):
    if os.path.isdir(os.path.join(png_dir, "washi")):
        return washi_hero(item, png_dir)
    im, d, t = base_canvas(item["theme"])
    files = []
    for root, _, fs in os.walk(png_dir):
        files += [os.path.join(root, f) for f in sorted(fs) if f.endswith(".png")]
    # pick a varied set
    picks = files[::max(1, len(files) // 34)][:34]
    import random
    rnd = random.Random(7)
    rnd.shuffle(picks)
    x, y, row_h = 90, 380, 0
    for f in picks:
        st = Image.open(f).convert("RGBA")
        maxd = 300 if "washi" in f or "highlights" in f else 180
        st.thumbnail((maxd, maxd))
        if x + st.width > S - 90:
            x, y, row_h = 90, y + row_h + 24, 0
        if y + st.height > S - 200:
            break
        im.alpha_composite(st, (x, y))
        x += st.width + 24
        row_h = max(row_h, st.height)
    headline(im, t, item["headline"], item["sub"])
    footer_chips(im, t, chips_for(item))
    return im


def save(im, path):
    im.convert("RGB").save(path, "WEBP", quality=86, method=6)


CAPTIONS = {
    "default": ["Look inside", "Every page is planned out", "Made for your tablet"],
}


def build_one(item):
    d = os.path.join(OUT, item["slug"])
    img_dir = os.path.join(d, "images")
    os.makedirs(img_dir, exist_ok=True)
    if item["category"] == "stickers":
        z = os.path.join(d, item["files"][0])
        tmp = f"/tmp/stk_{item['slug']}"
        with zipfile.ZipFile(z) as zz:
            zz.extractall(tmp)
        root = os.path.join(tmp, os.listdir(tmp)[0])
        save(sticker_hero(item, os.path.join(root, "PNG")), os.path.join(img_dir, "1-cover.webp"))
        book = [os.path.join(root, f) for f in os.listdir(root) if f.endswith(".pdf")][0]
        caps = ["Sticker book included", "Ready to drag and drop", "Crisp on any screen"]
        for i, pg in enumerate([1, 3, 6]):
            save(inside(item, book, pg, caps[i], i + 2), os.path.join(img_dir, f"{i + 2}-inside.webp"))
        return item["slug"]
    pdf = os.path.join(d, item["files"][0])
    save(hero(item, pdf), os.path.join(img_dir, "1-cover.webp"))
    caps = ["Look inside", "Every tab is clickable" if item["hyperlinked"] else "Print as many as you need",
            f"{item['pages']} pages" if item.get("pages") and item["pages"] > 20 else "Simple & practical"]
    for i, pg in enumerate(item["picks"]):
        save(inside(item, pdf, pg, caps[i], i + 2), os.path.join(img_dir, f"{i + 2}-inside.webp"))
    return item["slug"]


if __name__ == "__main__":
    items = json.load(open(os.path.join(OUT, "listings.json")))
    only = set(sys.argv[1:])
    todo = [i for i in items if not only or i["slug"] in only or str(i["n"]) in only]
    with ThreadPoolExecutor(6) as ex:
        for s in ex.map(build_one, todo):
            print("ok", s, flush=True)
