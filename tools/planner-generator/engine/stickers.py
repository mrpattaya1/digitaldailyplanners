"""Sticker generator: SVG artwork → transparent PNGs (+ a sticker-book PDF).

Icons come from Lucide (ISC license; notice shipped inside every sticker ZIP).
"""
from __future__ import annotations

import math
import os
import re
import shutil
import subprocess
import zipfile
from concurrent.futures import ThreadPoolExecutor

import ddp  # noqa: F401  (registers fonts for the sticker-book PDF)

LUCIDE = "/tmp/lucide/node_modules/lucide-static/icons"
LUCIDE_LICENSE = "/tmp/lucide/node_modules/lucide-static/LICENSE"
FONT_D = "Fraunces"
FONT_S = "DM Sans"

PALETTES = {
    "neutral": ["#E8B79E", "#EBC9A1", "#CFD8B4", "#B9CDBB", "#AFC6C9", "#B4C0D8", "#C7BBD9", "#D9B9CC", "#E3B5B5", "#D8C2AE"],
    "pastel": ["#F7C6D3", "#F9D3C2", "#FBE3B5", "#E6EDB8", "#C8E7CF", "#BDE3E1", "#BFD7F2", "#CEC8F2", "#E2C6EE", "#F2C4E3"],
    "rainbow": ["#FF8A80", "#FFAB76", "#FFD36E", "#C9E36F", "#7ED6A1", "#6FD0D0", "#7BB7F5", "#9C9BF5", "#C792EA", "#F28CC8"],
    "bold": ["#E76F51", "#F4A261", "#E9C46A", "#2A9D8F", "#264653", "#8AB17D", "#6D597A", "#B56576", "#457B9D", "#E07A5F"],
}
INK = "#2E2622"


def esc(s):
    return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def lucide_inner(name):
    svg = open(os.path.join(LUCIDE, f"{name}.svg")).read()
    m = re.search(r"<svg[^>]*>(.*)</svg>", svg, re.S)
    return re.sub(r"<!--.*?-->", "", m.group(1), flags=re.S).strip()


def wrap(w, h, body, pad=14):
    """Die-cut sticker: white outline via a stroked duplicate + soft shadow."""
    W, H = w + pad * 2, h + pad * 2
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="{-pad} {-pad} {W} {H}">'
            f'<defs><filter id="sh" x="-20%" y="-20%" width="140%" height="140%">'
            f'<feDropShadow dx="0" dy="2" stdDeviation="2.5" flood-opacity="0.18"/></filter></defs>'
            f'<g filter="url(#sh)">{body}</g></svg>')


def die(shape_svg, border=7):
    """Shape drawn twice: thick white stroke behind, colored on top."""
    white = re.sub(r'fill="[^"]*"', 'fill="#fff"', shape_svg)
    white = white.replace("/>", f' stroke="#fff" stroke-width="{border * 2}" stroke-linejoin="round"/>', 1)
    return white + shape_svg


# ---------------------------------------------------------------- functional stickers
ICONS = ["calendar", "cake", "briefcase", "phone", "mail", "plane", "car", "shopping-cart", "banknote", "credit-card",
         "house", "heart", "star", "bell", "alarm-clock", "dumbbell", "utensils", "coffee", "book-open",
         "graduation-cap", "pencil", "stethoscope", "pill", "scissors", "gift", "party-popper", "music", "clapperboard",
         "gamepad-2", "camera", "paw-print", "baby", "users", "laptop", "video", "palette", "sprout", "sun", "moon",
         "bed", "bath", "shirt", "wrench", "trash-2", "droplet", "apple", "salad", "bike", "footprints", "map-pin",
         "tent", "flag", "target", "trophy", "lightbulb", "circle-check", "clock", "hourglass", "flower-2", "leaf"]

LABELS = ["Meeting", "Appointment", "Pay day", "Bills due", "Birthday", "Date night", "Workout", "Meal prep", "Laundry",
          "Grocery run", "Deadline", "Due today", "Exam", "Study", "Travel", "Vacation", "Self care", "Doctor", "Dentist",
          "Call", "Email", "Errands", "Clean", "Trash day", "Reminder", "Important", "Don't forget", "To do", "Done!",
          "Free day", "Holiday", "Party", "Rest day", "Read", "Journal", "Water plants", "Vet", "School", "No spend day",
          "Family time"]

HEADERS = ["TO DO", "TODAY", "THIS WEEK", "GOALS", "NOTES", "PRIORITIES", "HABITS", "MEALS", "BUDGET", "GRATITUDE",
           "REMINDERS", "IDEAS"]


def s_icon(name, col):
    r = 46
    body = die(f'<circle cx="{r}" cy="{r}" r="{r}" fill="{col}"/>') + \
        f'<g transform="translate({r - 26} {r - 26}) scale(2.1667)" fill="none" stroke="{INK}" stroke-width="1.9" ' \
        f'stroke-linecap="round" stroke-linejoin="round">{lucide_inner(name)}</g>'
    return wrap(2 * r, 2 * r, body)


def s_label(text, col, ink=INK):
    fs = 26
    w = int(len(text) * fs * 0.56 + 48)
    h = 50
    body = die(f'<rect x="0" y="0" width="{w}" height="{h}" rx="25" fill="{col}"/>') + \
        f'<text x="{w / 2}" y="{h / 2 + 9}" font-family="{FONT_S}" font-weight="600" font-size="{fs}" fill="{ink}" ' \
        f'text-anchor="middle">{esc(text)}</text>'
    return wrap(w, h, body)


def s_date(n, col):
    s = 74
    body = die(f'<rect width="{s}" height="{s}" rx="18" fill="{col}"/>') + \
        f'<text x="{s / 2}" y="{s / 2 + 14}" font-family="{FONT_D}" font-weight="600" font-size="40" fill="{INK}" ' \
        f'text-anchor="middle">{n}</text>'
    return wrap(s, s, body)


def s_note(col, lined=False):
    s, f = 220, 34
    shape = f'<path d="M0 10 Q0 0 10 0 H{s - 10} Q{s} 0 {s} 10 V{s - f} L{s - f} {s} H10 Q0 {s} 0 {s - 10} Z" fill="{col}"/>'
    body = die(shape) + f'<path d="M{s} {s - f} L{s - f} {s} L{s - f} {s - f + 6} Q{s - f} {s - f} {s - f + 6} {s - f} Z" fill="#000" opacity=".12"/>'
    if lined:
        body += "".join(f'<line x1="18" x2="{s - 18}" y1="{y}" y2="{y}" stroke="{INK}" stroke-opacity=".22" stroke-width="1.6"/>'
                        for y in range(50, s - 30, 30))
    return wrap(s, s, body)


def s_header(text, col):
    fs = 30
    w = int(len(text) * fs * 0.72 + 80)
    h = 58
    shape = f'<path d="M0 0 H{w} L{w - 18} {h / 2} L{w} {h} H0 L18 {h / 2} Z" fill="{col}"/>'
    body = die(shape) + f'<text x="{w / 2}" y="{h / 2 + 10}" font-family="{FONT_S}" font-weight="700" letter-spacing="3" ' \
        f'font-size="{fs}" fill="{INK}" text-anchor="middle">{esc(text)}</text>'
    return wrap(w, h, body)


def s_tab(text, col):
    w, h = 140, 56
    body = die(f'<rect width="{w}" height="{h}" rx="14" fill="{col}"/>') + \
        f'<text x="{w / 2}" y="{h / 2 + 10}" font-family="{FONT_S}" font-weight="700" letter-spacing="2" font-size="28" ' \
        f'fill="{INK}" text-anchor="middle">{text}</text>'
    return wrap(w, h, body)


def s_tracker(kind, col):
    if kind == "water":
        w, h = 400, 70
        drops = "".join(f'<g transform="translate({16 + i * 47} 12)"><path d="M18 0 C18 0 0 22 0 32 A18 18 0 0 0 36 32 C36 22 18 0 18 0Z" '
                        f'fill="none" stroke="{INK}" stroke-width="2.4"/></g>' for i in range(8))
        body = die(f'<rect width="{w}" height="{h}" rx="20" fill="{col}"/>') + drops
    elif kind == "habit":
        w, h = 420, 64
        body = die(f'<rect width="{w}" height="{h}" rx="20" fill="{col}"/>') + "".join(
            f'<circle cx="{34 + i * 59}" cy="{h / 2}" r="18" fill="#fff" stroke="{INK}" stroke-width="2"/>'
            f'<text x="{34 + i * 59}" y="{h / 2 + 6}" font-family="{FONT_S}" font-weight="700" font-size="16" fill="{INK}" '
            f'text-anchor="middle">{"MTWTFSS"[i]}</text>' for i in range(7))
    else:  # progress
        w, h = 420, 56
        body = die(f'<rect width="{w}" height="{h}" rx="20" fill="{col}"/>') + \
            f'<rect x="20" y="18" width="{w - 40}" height="20" rx="10" fill="#fff" stroke="{INK}" stroke-width="2"/>' + "".join(
                f'<line x1="{20 + (w - 40) * k / 4}" x2="{20 + (w - 40) * k / 4}" y1="18" y2="38" stroke="{INK}" stroke-width="1.4"/>'
                for k in range(1, 4))
    return wrap(w, h, body)


def functional_set(palette):
    cols = PALETTES[palette]
    out = []
    for k in range(4):
        for i, ic in enumerate(ICONS):
            out.append((f"icons/{ic}-{k + 1}", s_icon(ic, cols[(i + k * 3) % len(cols)])))
    for k in range(3):
        for i, lb in enumerate(LABELS):
            slug = re.sub(r"[^a-z0-9]+", "-", lb.lower()).strip("-")
            out.append((f"labels/{slug}-{k + 1}", s_label(lb, cols[(i + k * 4) % len(cols)])))
    for k in range(2):
        for n in range(1, 32):
            out.append((f"dates/{n:02d}-{k + 1}", s_date(n, cols[(n + k * 5) % len(cols)])))
    for i, c in enumerate(cols + cols[:2]):
        out.append((f"sticky-notes/plain-{i + 1}", s_note(c)))
        out.append((f"sticky-notes/lined-{i + 1}", s_note(c, True)))
    for k in range(2):
        for i, hd in enumerate(HEADERS):
            out.append((f"headers/{hd.lower().replace(' ', '-')}-{k + 1}", s_header(hd, cols[(i + k * 5) % len(cols)])))
    for i, m in enumerate("JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC".split()):
        out.append((f"tabs/{m.lower()}", s_tab(m, cols[i % len(cols)])))
    for i, d in enumerate("MON TUE WED THU FRI SAT SUN".split()):
        out.append((f"tabs/{d.lower()}", s_tab(d, cols[(i + 3) % len(cols)])))
    for k, kind in enumerate(["water", "habit", "progress"] * 4):
        out.append((f"trackers/{kind}-{k // 3 + 1}", s_tracker(kind, cols[(k * 3) % len(cols)])))
    return out


# ---------------------------------------------------------------- washi & aesthetic stickers
def pattern(kind, col, pid):
    c2 = "#ffffff"
    defs = {
        "stripes": f'<pattern id="{pid}" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="16" height="16" fill="{col}"/><rect width="7" height="16" fill="{c2}" opacity=".5"/></pattern>',
        "dots": f'<pattern id="{pid}" width="18" height="18" patternUnits="userSpaceOnUse"><rect width="18" height="18" fill="{col}"/><circle cx="9" cy="9" r="3.4" fill="{c2}" opacity=".75"/></pattern>',
        "gingham": f'<pattern id="{pid}" width="20" height="20" patternUnits="userSpaceOnUse"><rect width="20" height="20" fill="{c2}"/><rect width="10" height="20" fill="{col}" opacity=".55"/><rect width="20" height="10" fill="{col}" opacity=".55"/></pattern>',
        "grid": f'<pattern id="{pid}" width="14" height="14" patternUnits="userSpaceOnUse"><rect width="14" height="14" fill="{col}"/><path d="M14 0V14H0" fill="none" stroke="{c2}" stroke-opacity=".7" stroke-width="1.4"/></pattern>',
        "waves": f'<pattern id="{pid}" width="30" height="16" patternUnits="userSpaceOnUse"><rect width="30" height="16" fill="{col}"/><path d="M0 8 Q7.5 2 15 8 T30 8" fill="none" stroke="{c2}" stroke-opacity=".8" stroke-width="2.4"/></pattern>',
        "chevron": f'<pattern id="{pid}" width="24" height="16" patternUnits="userSpaceOnUse"><rect width="24" height="16" fill="{col}"/><path d="M0 12 L12 4 L24 12" fill="none" stroke="{c2}" stroke-opacity=".75" stroke-width="3"/></pattern>',
        "plaid": f'<pattern id="{pid}" width="28" height="28" patternUnits="userSpaceOnUse"><rect width="28" height="28" fill="{col}"/><rect x="0" y="10" width="28" height="4" fill="{c2}" opacity=".5"/><rect x="10" y="0" width="4" height="28" fill="{c2}" opacity=".5"/><rect x="0" y="20" width="28" height="1.5" fill="{INK}" opacity=".15"/><rect x="20" y="0" width="1.5" height="28" fill="{INK}" opacity=".15"/></pattern>',
        "stars": f'<pattern id="{pid}" width="26" height="26" patternUnits="userSpaceOnUse"><rect width="26" height="26" fill="{col}"/><path d="M13 6 L14.8 11 L20 11.2 L15.9 14.4 L17.4 19.5 L13 16.5 L8.6 19.5 L10.1 14.4 L6 11.2 L11.2 11Z" fill="{c2}" opacity=".8"/></pattern>',
        "floral": f'<pattern id="{pid}" width="30" height="30" patternUnits="userSpaceOnUse"><rect width="30" height="30" fill="{col}"/>' + "".join(
            f'<circle cx="{15 + 5 * math.cos(a)}" cy="{15 + 5 * math.sin(a)}" r="3.6" fill="{c2}" opacity=".75"/>' for a in [k * math.pi / 2.5 for k in range(5)]) +
            f'<circle cx="15" cy="15" r="2.6" fill="{INK}" opacity=".25"/></pattern>',
        "solid": f'<pattern id="{pid}" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="{col}"/><rect width="10" height="1" fill="{c2}" opacity=".18"/></pattern>',
    }
    return defs[kind]


def s_washi(kind, col, i):
    w, h = 520, 64
    zz = 7
    right = " ".join(f"L{(w if k % 2 == 0 else w - zz)} {k * h / 8:.1f}" for k in range(9))
    left = " ".join(f"L{(0 if k % 2 == 0 else zz)} {h - k * h / 8:.1f}" for k in range(9))
    pid = f"p{i}"
    body = f'<defs>{pattern(kind, col, pid)}</defs><path d="M0 0 {right} {left} Z" fill="url(#{pid})" opacity=".9"/>'
    return wrap(w, h, body, pad=10)


def s_clip(col):
    w, h = 60, 150
    body = f'<path d="M20 140 V30 A16 16 0 0 1 52 30 V120 A10 10 0 0 1 32 120 V40" fill="none" stroke="#fff" stroke-width="14" stroke-linecap="round"/>' \
           f'<path d="M20 140 V30 A16 16 0 0 1 52 30 V120 A10 10 0 0 1 32 120 V40" fill="none" stroke="{col}" stroke-width="6" stroke-linecap="round"/>'
    return wrap(w, h, body)


def s_corner(col, i):
    s = 150
    pid = f"c{i}"
    body = f'<defs>{pattern("stripes" if i % 2 else "dots", col, pid)}</defs>' \
           f'<g transform="rotate(-45 75 75)"><rect x="-10" y="50" width="170" height="50" fill="url(#{pid})" opacity=".9"/></g>'
    return wrap(s, s, body)


def s_doodle(kind, col):
    sw = 7
    paths = {
        "star": "M50 8 L61 38 L94 39 L68 59 L77 91 L50 72 L23 91 L32 59 L6 39 L39 38Z",
        "heart": "M50 88 C20 66 6 50 6 32 A22 22 0 0 1 50 22 A22 22 0 0 1 94 32 C94 50 80 66 50 88Z",
        "sparkle": "M50 4 C54 38 62 46 96 50 C62 54 54 62 50 96 C46 62 38 54 4 50 C38 46 46 38 50 4Z",
        "arrow": "M8 62 C30 30 60 26 86 40 M70 24 L88 41 L66 54",
        "swirl": "M50 50 m-4 0 a4 4 0 1 1 8 0 a12 12 0 1 1 -24 0 a20 20 0 1 1 40 0 a28 28 0 1 1 -56 0",
        "underline": "M6 60 C30 48 50 70 70 56 S94 48 96 52",
        "circle": "M52 10 C80 8 94 30 92 52 C90 78 66 92 46 90 C20 88 6 68 10 44 C13 24 30 12 58 14",
        "flower": " ".join(f"M50 50 m{22 * math.cos(a):.1f} {22 * math.sin(a):.1f} a14 14 0 1 0 0.1 0" for a in [k * 2 * math.pi / 6 for k in range(6)]),
        "moon": "M66 10 A40 40 0 1 0 90 66 A32 32 0 1 1 66 10Z",
        "cloud": "M24 72 A16 16 0 0 1 26 40 A22 22 0 0 1 68 34 A18 18 0 0 1 80 72Z",
        "leaf": "M14 86 C14 40 44 14 88 12 C86 56 60 86 14 86Z M14 86 L60 40",
        "lightning": "M58 4 L22 56 H48 L40 96 L80 40 H54Z",
    }
    filled = kind in ("star", "heart", "sparkle", "moon", "cloud", "lightning")
    d = paths[kind]
    base = f'<path d="{d}" fill="none" stroke="#fff" stroke-width="{sw + 12}" stroke-linecap="round" stroke-linejoin="round"/>'
    top = (f'<path d="{d}" fill="{col}" stroke="{col}" stroke-width="3" stroke-linejoin="round"/>' if filled else
           f'<path d="{d}" fill="none" stroke="{col}" stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round"/>')
    return wrap(100, 100, base + top)


def s_polaroid(col):
    w, h = 220, 260
    body = die(f'<rect width="{w}" height="{h}" rx="6" fill="#fff"/>', 4) + \
        f'<rect x="14" y="14" width="{w - 28}" height="{w - 28}" fill="{col}" opacity=".55"/>'
    return wrap(w, h, body)


def s_torn(col, i):
    w, h = 300, 200
    import random
    rnd = random.Random(i)
    top = " ".join(f"L{x} {rnd.uniform(0, 8):.1f}" for x in range(0, w + 1, 12))
    body = die(f'<path d="M0 6 {top} L{w} {h} L0 {h}Z" fill="{col}"/>') + "".join(
        f'<line x1="18" x2="{w - 18}" y1="{y}" y2="{y}" stroke="{INK}" stroke-opacity=".18" stroke-width="1.5"/>' for y in range(50, h - 10, 28))
    return wrap(w, h, body)


def s_highlight(col):
    w, h = 360, 54
    body = f'<path d="M6 10 Q180 0 354 8 L350 46 Q180 54 4 44Z" fill="{col}" opacity=".55"/>'
    return wrap(w, h, body)


WASHI_KINDS = ["stripes", "dots", "gingham", "grid", "waves", "chevron", "plaid", "stars", "floral", "solid"]
DOODLES = ["star", "heart", "sparkle", "arrow", "swirl", "underline", "circle", "flower", "moon", "cloud", "leaf", "lightning"]


def aesthetic_set(palette="neutral"):
    cols = PALETTES[palette][:8]
    out = []
    i = 0
    for kind in WASHI_KINDS:
        for c in cols:
            out.append((f"washi/{kind}-{cols.index(c) + 1}", s_washi(kind, c, i)))
            i += 1
    for k, c in enumerate(cols):
        out.append((f"paper-clips/clip-{k + 1}", s_clip(c)))
        out.append((f"tape-corners/corner-{k + 1}", s_corner(c, k)))
        out.append((f"torn-notes/note-{k + 1}", s_torn(c, k)))
        out.append((f"highlights/swash-{k + 1}", s_highlight(c)))
    for k in range(6):
        out.append((f"polaroids/frame-{k + 1}", s_polaroid(cols[k])))
    for dk in DOODLES:
        for k in range(4):
            out.append((f"doodles/{dk}-{k + 1}", s_doodle(dk, PALETTES["bold"][(DOODLES.index(dk) + k * 3) % 10])))
    return out


# ---------------------------------------------------------------- export
def render(items, outdir, scale=2.0):
    os.makedirs(outdir, exist_ok=True)

    def one(item):
        name, svg = item
        path = os.path.join(outdir, name + ".png")
        os.makedirs(os.path.dirname(path), exist_ok=True)
        subprocess.run(["rsvg-convert", "-z", str(scale), "-o", path], input=svg.encode(), check=True)
        return path
    with ThreadPoolExecutor(8) as ex:
        return list(ex.map(one, items))


def sticker_book(pngs, pdf_path, title, theme_bg="#FFFDF9"):
    """Lay stickers out on iPad-sized pages so they can be lasso-copied in any app."""
    from reportlab.lib.utils import ImageReader
    from reportlab.pdfgen import canvas
    from reportlab.lib.colors import HexColor
    from PIL import Image
    W, H = 810, 1080
    c = canvas.Canvas(pdf_path, pagesize=(W, H))
    c.setTitle(title)
    c.setAuthor("Digital Daily Planners")
    groups = {}
    for pth in pngs:
        groups.setdefault(os.path.basename(os.path.dirname(pth)), []).append(pth)
    pages = 0
    for g, files in groups.items():
        i = 0
        while i < len(files):
            c.setFillColor(HexColor(theme_bg))
            c.rect(0, 0, W, H, stroke=0, fill=1)
            c.setFillColor(HexColor("#2E2622"))
            c.setFont("Disp", 28)
            c.drawString(44, H - 70, g.replace("-", " ").title())
            x, y, rowh = 44, H - 100, 0
            while i < len(files):
                im = Image.open(files[i])
                iw, ih = im.size
                sc = min(1.0, 150 / max(iw, ih)) if g not in ("washi", "highlights") else min(1.0, 330 / iw)
                if g in ("sticky-notes", "polaroids", "torn-notes"):
                    sc = min(1.0, 170 / max(iw, ih))
                dw, dh = iw * sc, ih * sc
                if x + dw > W - 40:
                    x, y, rowh = 44, y - rowh - 14, 0
                if y - dh < 40:
                    break
                c.drawImage(ImageReader(files[i]), x, y - dh, dw, dh, mask="auto")
                x += dw + 12
                rowh = max(rowh, dh)
                i += 1
            c.showPage()
            pages += 1
    c.save()
    return pages


def package(name, items, workdir, zip_path, title, readme):
    if os.path.exists(workdir):
        shutil.rmtree(workdir)
    pngs = render(items, os.path.join(workdir, "PNG"))
    book = os.path.join(workdir, f"{name} - Sticker Book.pdf")
    pages = sticker_book(sorted(pngs), book, title)
    shutil.copy(LUCIDE_LICENSE, os.path.join(workdir, "LICENSE-lucide-icons.txt"))
    with open(os.path.join(workdir, "README.txt"), "w") as f:
        f.write(readme)
    with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as z:
        for root, _, files in os.walk(workdir):
            for fn in files:
                full = os.path.join(root, fn)
                z.write(full, os.path.join(name, os.path.relpath(full, workdir)))
    return len(pngs), pages, sorted(pngs)
