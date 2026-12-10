"""
Digital Daily Planners — planner PDF engine.

Builds hyperlinked digital planners (GoodNotes / Notability / Noteshelf /
Samsung Notes / Xodo compatible PDFs) from reusable page templates.
Coordinates are reportlab points, origin bottom-left.
"""
from __future__ import annotations

import calendar
import datetime as dt
import os
from contextlib import contextmanager
from dataclasses import dataclass, field

from reportlab.lib.colors import HexColor, Color
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas

FONT_DIR = os.path.join(os.path.dirname(__file__), "..", "fonts")
for name, file in [("Disp", "Fraunces-SemiBold.ttf"), ("DispI", "Fraunces-Italic.ttf"),
                   ("Sans", "DMSans-Regular.ttf"), ("SansB", "DMSans-SemiBold.ttf")]:
    pdfmetrics.registerFont(TTFont(name, os.path.join(FONT_DIR, file)))

PORTRAIT = (810, 1080)     # 3:4 — fills an iPad screen
LANDSCAPE = (1080, 810)
LETTER = (612, 792)
A5 = (419.53, 595.28)

MONTHS = ["January", "February", "March", "April", "May", "June", "July",
          "August", "September", "October", "November", "December"]
MON3 = [m[:3].upper() for m in MONTHS]


def hx(s: str) -> Color:
    return HexColor(s)


@dataclass
class Theme:
    name: str
    page: str = "#FFFDF9"
    bg: str = "#F4ECE3"
    ink: str = "#2E2622"
    muted: str = "#8C7F76"
    line: str = "#E4DAD0"
    accent: str = "#C8643B"
    soft: str = "#F6EEE6"        # box fill
    tabs: list = field(default_factory=lambda: ["#E8B79E", "#EBC9A1", "#E9D6A6", "#CFD8B4", "#B9CDBB",
                                                "#AFC6C9", "#B4C0D8", "#C7BBD9", "#D9B9CC", "#E3B5B5",
                                                "#D8C2AE", "#CBB9A6"])
    tab_ink: str = "#2E2622"
    dark: bool = False


THEMES = {
    "neutral": Theme("Warm Neutral"),
    "minimal": Theme("Minimal Neutral", page="#FFFFFF", bg="#EFEBE6", ink="#24211F", muted="#8F8780", line="#E6E1DB",
                     accent="#8A6F5A", soft="#F5F2EE",
                     tabs=["#E9E1D7", "#E2D8CC", "#DBCFC1", "#D4C6B6", "#CDBDAB", "#C6B4A0",
                           "#CDBDAB", "#D4C6B6", "#DBCFC1", "#E2D8CC", "#E9E1D7", "#EFE9E2"]),
    "pastel": Theme("Pastel", page="#FFFEFC", bg="#F6EFF4", ink="#3A3346", muted="#9A90A6", line="#ECE4EE",
                    accent="#B077A8", soft="#FAF4F8",
                    tabs=["#F7C6D3", "#F9D3C2", "#FBE3B5", "#E6EDB8", "#C8E7CF", "#BDE3E1",
                          "#BFD7F2", "#CEC8F2", "#E2C6EE", "#F2C4E3", "#F7CFCF", "#EFD9C7"]),
    "rainbow": Theme("Rainbow", page="#FFFFFF", bg="#FFF6EC", ink="#262335", muted="#8B87A0", line="#ECE8F2",
                     accent="#F0643C", soft="#FBF8F4",
                     tabs=["#FF8A80", "#FFAB76", "#FFD36E", "#C9E36F", "#7ED6A1", "#6FD0D0",
                           "#7BB7F5", "#9C9BF5", "#C792EA", "#F28CC8", "#FF9EB0", "#FFC28A"]),
    "gold": Theme("Gold & Ivory", page="#FFFCF5", bg="#F3EBDD", ink="#2B2620", muted="#9A8C78", line="#E9DFCD",
                  accent="#B08D4C", soft="#F8F2E6",
                  tabs=["#E8D7B0", "#E2CFA3", "#DCC796", "#D6BF8A", "#D0B77E", "#CAAF73",
                        "#D0B77E", "#D6BF8A", "#DCC796", "#E2CFA3", "#E8D7B0", "#EEDFBD"]),
    "botanical": Theme("Botanical", page="#FCFDF9", bg="#E8EFE4", ink="#22322A", muted="#7F907F", line="#DDE6D8",
                       accent="#5E7A6B", soft="#F1F5EE",
                       tabs=["#C9D9B9", "#BFD3B2", "#B4CCAA", "#A9C4A2", "#C7D7C9", "#D8E2C0",
                             "#E6DDB7", "#E9CDB0", "#D9C2A9", "#C9D0B4", "#BCC9AE", "#B1C3A8"]),
    "ocean": Theme("Ocean", page="#FBFDFF", bg="#E6EEF4", ink="#1F2E3A", muted="#7D8E9C", line="#DCE6EE",
                   accent="#3E7CA6", soft="#F1F6FA",
                   tabs=["#B9D7EA", "#A9CDE4", "#9CC4DE", "#B5DAD6", "#C4E2D2", "#D7E6C8",
                         "#E7E2C3", "#E9D2BD", "#DCC6D9", "#C8C7E6", "#B8C9EA", "#C3D9EE"]),
    "berry": Theme("Berry", page="#FFFCFD", bg="#F5E8EC", ink="#3A2129", muted="#A08690", line="#EFDDE3",
                   accent="#A23E5E", soft="#FAF1F4",
                   tabs=["#E9B3C3", "#E5A7B9", "#DFA0B5", "#D9A5C3", "#CDAFD3", "#C3B6DB",
                         "#D2C1DE", "#E2C8D7", "#EDC9C9", "#F0D2C2", "#EBC3BA", "#E4B6B9"]),
    "dark": Theme("Midnight", page="#1E1C22", bg="#141317", ink="#F2EDE6", muted="#A49C94", line="#36323A",
                  accent="#D4A55C", soft="#26232B",
                  tabs=["#3B3542", "#40394A", "#463E51", "#4B4358", "#50485F", "#554D66",
                        "#50485F", "#4B4358", "#463E51", "#40394A", "#3B3542", "#36313D"],
                  tab_ink="#F2EDE6", dark=True),
    "sunny": Theme("Sunny", page="#FFFEF8", bg="#FDF3D6", ink="#33301F", muted="#9A9271", line="#EFE8CF",
                   accent="#E0913A", soft="#FDF9EA",
                   tabs=["#FBD38D", "#F9C77D", "#F6BB70", "#F4AE6C", "#F2A07A", "#E9A3A0",
                         "#D9B0C4", "#BFB9DB", "#A9C7E3", "#A5D5D0", "#B9DDB0", "#D8E3A0"]),
}


class Planner:
    """A hyperlinked PDF built from page templates."""

    def __init__(self, path: str, theme: Theme, size=PORTRAIT, tabs=None, title="", author="Digital Daily Planners",
                 subject="", keywords="", virtual_w=None):
        self.path = path
        self.t = theme
        # virtual_w: lay pages out at this width and scale to the real paper size (keeps small sizes uncluttered)
        self.scale = size[0] / virtual_w if virtual_w else 1.0
        self.W, self.H = size[0] / self.scale, size[1] / self.scale
        self.c = canvas.Canvas(path, pagesize=size, pageCompression=1)
        self.c.setTitle(title)
        self.c.setAuthor(author)
        self.c.setSubject(subject)
        self.c.setKeywords(keywords)
        self.c.setCreator("digitaldailyplanners.com")
        self.tabs = tabs or []          # list of (label, dest)
        self.pages = 0
        self.dests: set[str] = set()
        self.links: set[str] = set()
        self.tab_w = 58 if self.tabs else 0

    # ---------------------------------------------------------------- primitives
    def fill(self, col):
        self.c.setFillColor(hx(col) if isinstance(col, str) else col)

    def stroke(self, col, w=1):
        self.c.setStrokeColor(hx(col) if isinstance(col, str) else col)
        self.c.setLineWidth(w)

    def rrect(self, x, y, w, h, r=10, fill=None, stroke=None, sw=1):
        if fill:
            self.fill(fill)
        if stroke:
            self.stroke(stroke, sw)
        self.c.roundRect(x, y, w, h, r, stroke=1 if stroke else 0, fill=1 if fill else 0)

    def text(self, x, y, s, font="Sans", size=12, col=None, align="left"):
        self.fill(col or self.t.ink)
        self.c.setFont(font, size)
        if align == "center":
            self.c.drawCentredString(x, y, s)
        elif align == "right":
            self.c.drawRightString(x, y, s)
        else:
            self.c.drawString(x, y, s)

    def width(self, s, font="Sans", size=12):
        return pdfmetrics.stringWidth(s, font, size)

    def fit(self, s, font, size, maxw):
        while size > 6 and self.width(s, font, size) > maxw:
            size -= 0.5
        return size

    def link(self, x, y, w, h, dest):
        self.links.add(dest)
        self.c.linkAbsolute("", dest, (x, y, x + w, y + h), thickness=0)

    def hline(self, x1, x2, y, col=None, w=0.8):
        self.stroke(col or self.t.line, w)
        self.c.line(x1, y, x2, y)

    def vline(self, x, y1, y2, col=None, w=0.8):
        self.stroke(col or self.t.line, w)
        self.c.line(x, y1, x, y2)

    def lines(self, x, y, w, h, gap=26, col=None):
        yy = y + h - gap
        while yy > y + 2:
            self.hline(x, x + w, yy, col)
            yy -= gap

    def dots(self, x, y, w, h, gap=18, col=None, r=0.9):
        """Dot grid, drawn once per size/color as a reusable PDF form (keeps files small)."""
        key = f"dots_{int(w)}_{int(h)}_{int(gap * 10)}_{(col or self.t.muted).strip('#')}_{int(r * 10)}"
        if not hasattr(self, "_forms"):
            self._forms = set()
        if key not in self._forms:
            self.c.beginForm(key, lowerx=0, lowery=0, upperx=w, uppery=h)
            self.fill(col or self.t.muted)
            yy = h - gap / 2
            while yy > 0:
                xx = gap / 2
                while xx < w:
                    self.c.circle(xx, yy, r, stroke=0, fill=1)
                    xx += gap
                yy -= gap
            self.c.endForm()
            self._forms.add(key)
        self.c.saveState()
        self.c.translate(x, y)
        self.c.doForm(key)
        self.c.restoreState()

    def grid(self, x, y, w, h, gap=18, col=None):
        self.stroke(col or self.t.line, 0.6)
        xx = x
        while xx <= x + w + 0.1:
            self.c.line(xx, y, xx, y + h)
            xx += gap
        yy = y
        while yy <= y + h + 0.1:
            self.c.line(x, yy, x + w, yy)
            yy += gap

    def checkbox(self, x, y, s=11, col=None):
        self.rrect(x, y, s, s, 2.5, stroke=col or self.t.muted, sw=0.9)

    def checklist(self, x, y, w, h, gap=28, label=None):
        yy = y + h - gap
        while yy > y + 2:
            self.checkbox(x, yy + 4)
            self.hline(x + 20, x + w, yy, w=0.7)
            yy -= gap

    def box(self, x, y, w, h, label=None, content=None, gap=26, fill=None, r=14):
        """Soft card with optional label and ruled/dotted/check content."""
        self.rrect(x, y, w, h, r, fill=fill or self.t.soft)
        top = y + h
        if label:
            self.text(x + 16, top - 26, label.upper(), "SansB", 9.5, self.t.muted)
            top -= 34
        inner = (x + 16, y + 10, w - 32, top - (y + 10))
        if content == "lines":
            self.lines(*inner, gap=gap)
        elif content == "dots":
            self.dots(*inner, gap=gap * 0.7)
        elif content == "check":
            self.checklist(*inner, gap=gap)
        elif content == "grid":
            self.grid(inner[0], inner[1] + 4, inner[2] - (inner[2] % 16), inner[3] - 8 - ((inner[3] - 8) % 16), 16)
        return inner

    # ---------------------------------------------------------------- page frame
    @property
    def content(self):
        """(x, y, w, h) of the usable content area below the header."""
        x = 44
        w = self.W - x - self.tab_w - 28
        return x, 36, w, self.H - 132 - 36

    def _tabs(self, active):
        if not self.tabs:
            return
        n = len(self.tabs)
        top, bot = self.H - 30, 30
        gap = 4
        th = (top - bot - gap * (n - 1)) / n
        x = self.W - self.tab_w
        for i, (label, dest) in enumerate(self.tabs):
            y = top - (i + 1) * th - i * gap
            col = self.t.tabs[i % len(self.t.tabs)]
            is_act = dest == active
            dx = -10 if is_act else 0
            self.rrect(x + dx, y, self.tab_w + 20, th, 8, fill=col)
            if is_act:
                self.rrect(x + dx, y, 4, th, 2, fill=self.t.accent)
            self.c.saveState()
            size = self.fit(label, "SansB", 10.5 if th > 40 else 9, th - 10)
            self.c.translate(x + dx + (self.tab_w + dx * -1) / 2 + 2 - dx / 2, y + th / 2)
            self.c.rotate(90)
            self.text(0, -3.5, label, "SansB", size, self.t.tab_ink, align="center")
            self.c.restoreState()
            self.link(x + dx, y, self.tab_w - dx, th, dest)

    @contextmanager
    def page(self, dest=None, title="", crumbs=None, active=None, kicker=None, nav=None, header=True):
        """Draws background, tabs and header; yields; then finishes the page."""
        c = self.c
        if self.scale != 1.0:
            if self.tabs:
                raise ValueError("scaled pages don't support hyperlinked tabs")
            c.saveState()
            c.scale(self.scale, self.scale)
        self.fill(self.t.page)
        c.rect(0, 0, self.W, self.H, stroke=0, fill=1)
        if dest:
            c.bookmarkPage(dest, fit="Fit")
            self.dests.add(dest)
        self._tabs(active)
        if header:
            x = 44
            if crumbs:
                cx = x
                for i, (label, d) in enumerate(crumbs):
                    if i:
                        self.text(cx, self.H - 50, "›", "Sans", 11, self.t.muted)
                        cx += 12
                    self.text(cx, self.H - 50, label, "SansB" if d else "Sans", 11, self.t.muted)
                    lw = self.width(label, "SansB" if d else "Sans", 11)
                    if d:
                        self.link(cx - 2, self.H - 56, lw + 4, 18, d)
                    cx += lw + 8
            elif kicker:
                self.text(x, self.H - 50, kicker.upper(), "SansB", 10.5, self.t.accent)
            if title:
                maxw = self.W - x - self.tab_w - 140
                size = self.fit(title, "Disp", 34, maxw)
                self.text(x, self.H - 92, title, "Disp", size)
            if nav:  # (prev_dest, next_dest)
                rx = self.W - self.tab_w - 28
                for i, (d, sym) in enumerate([(nav[1], "›"), (nav[0], "‹")]):
                    if not d:
                        continue
                    bx = rx - 32 - i * 40
                    self.rrect(bx, self.H - 100, 32, 32, 16, fill=self.t.soft)
                    self.text(bx + 16, self.H - 91, sym, "SansB", 18, self.t.ink, align="center")
                    self.link(bx, self.H - 100, 32, 32, d)
            self.hline(x, self.W - self.tab_w - 28, self.H - 116, self.t.line, 1)
        yield
        if self.scale != 1.0:
            c.restoreState()
        c.showPage()
        self.pages += 1

    def save(self):
        missing = self.links - self.dests
        if missing:
            raise RuntimeError(f"{os.path.basename(self.path)}: {len(missing)} broken links, e.g. {sorted(missing)[:5]}")
        self.c.save()
        return self.pages

    # ---------------------------------------------------------------- shared pages
    def cover(self, title, subtitle="", year=None, dest="cover", edition=None):
        t = self.t
        with self.page(dest, header=False, active=None):
            W, H = self.W - self.tab_w, self.H
            cx0, cy0, cw, ch = 34, 34, W - 58, H - 68
            self.rrect(cx0, cy0, cw, ch, 26, fill=t.bg)
            self.rrect(cx0 + 20, cy0 + 20, cw - 40, ch - 40, 18, stroke=t.line if not t.dark else t.muted, sw=1)
            # spine of colored page-tabs peeking from the right edge
            n = 12
            th = (ch - 120) / n
            for i in range(n):
                self.rrect(cx0 + cw - 14, cy0 + 60 + i * th + 3, 22, th - 6, 6, fill=t.tabs[(n - 1 - i) % len(t.tabs)])
            mid = cx0 + cw / 2
            yy = cy0 + ch * 0.66
            if edition:
                self.text(mid, yy + 86, edition.upper(), "SansB", 12, t.accent, align="center")
            words = title.split(" ")
            lines = [title] if self.width(title, "Disp", 60) < cw - 140 else \
                [" ".join(words[: (len(words) + 1) // 2]), " ".join(words[(len(words) + 1) // 2:])]
            for i, ln in enumerate(lines):
                size = self.fit(ln, "Disp", 64 if self.W < 900 else 70, cw - 140)
                self.text(mid, yy - i * (size + 10), ln, "Disp", size, t.ink, align="center")
            yy -= len(lines) * 74
            if year:
                self.text(mid, yy - 70, str(year), "DispI", 104, t.accent, align="center")
                yy -= 110
            # ornament
            for i in range(7):
                self.c.setFillColor(hx(t.tabs[i * 2 % len(t.tabs)]))
                self.c.circle(mid - 54 + i * 18, yy - 30, 4.5, stroke=0, fill=1)
            if subtitle:
                self.text(mid, cy0 + 120, subtitle, "Sans", 15, t.muted, align="center")
            self.text(mid, cy0 + 64, "DIGITAL DAILY PLANNERS", "SansB", 10.5, t.muted, align="center")

    def how_to(self, dest="howto", sections=None, active=None, title="How to use your planner"):
        x, y, w, h = self.content
        with self.page(dest, title=title, kicker="Start here", active=active):
            items = sections or [
                ("Tap to navigate", "Every tab on the side, every month name and every date is a link. Tap it to jump straight there."),
                ("Use the right mode", "In GoodNotes, tap with your finger or switch to Read-only mode to follow links. In Notability, deselect your pen first."),
                ("Keep it as one file", "Import the PDF as a single document. Splitting or reordering pages can break the links."),
                ("Duplicate what you need", "Need more notes pages? Long-press a page thumbnail and duplicate it, or add a template page."),
                ("Make it yours", "Add stickers, photos and handwriting. Lasso tool + copy/paste works well for repeating labels."),
            ]
            yy = y + h - 20
            for i, (head, body) in enumerate(items):
                self.rrect(x, yy - 104, w, 96, 16, fill=self.t.soft)
                self.rrect(x + 18, yy - 78, 44, 44, 22, fill=self.t.tabs[i % 12])
                self.text(x + 40, yy - 63, str(i + 1), "Disp", 20, self.t.tab_ink if not self.t.dark else self.t.ink, align="center")
                self.text(x + 80, yy - 42, head, "SansB", 15)
                self.para(x + 80, yy - 62, body, w - 110, 12.5, 17)
                yy -= 116

    def para(self, x, y, s, maxw, size=12, lead=17, font="Sans", col=None):
        words, line, yy = s.split(), "", y
        for wd in words:
            test = (line + " " + wd).strip()
            if self.width(test, font, size) > maxw:
                self.text(x, yy, line, font, size, col or self.t.muted)
                yy -= lead
                line = wd
            else:
                line = test
        if line:
            self.text(x, yy, line, font, size, col or self.t.muted)
            yy -= lead
        return yy

    # ---------------------------------------------------------------- calendar logic
    @staticmethod
    def weeks_of_year(year, week_start="monday"):
        first = dt.date(year, 1, 1)
        off = first.weekday() if week_start == "monday" else (first.weekday() + 1) % 7
        start = first - dt.timedelta(days=off)
        weeks = []
        while start <= dt.date(year, 12, 31):
            weeks.append(start)
            start += dt.timedelta(days=7)
        return weeks

    @staticmethod
    def dow_labels(week_start):
        base = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
        return base if week_start == "monday" else base[-1:] + base[:-1]

    @staticmethod
    def month_matrix(year, m, week_start):
        cal = calendar.Calendar(firstweekday=0 if week_start == "monday" else 6)
        return cal.monthdatescalendar(year, m)

    def mini_month(self, x, y, w, year, m, week_start, day_dest=None, title_dest=None, title=True, h=None,
                   highlight=None):
        """Small month calendar. Returns height used."""
        rows = self.month_matrix(year, m, week_start)
        cw = w / 7
        top = y
        if title:
            self.text(x, top - 14, MONTHS[m - 1], "SansB", 12, self.t.ink)
            if title_dest:
                self.link(x - 2, top - 18, self.width(MONTHS[m - 1], "SansB", 12) + 6, 18, title_dest)
            top -= 24
        for i, d in enumerate(self.dow_labels(week_start)):
            self.text(x + cw * i + cw / 2, top - 10, d[0], "SansB", 8, self.t.muted, align="center")
        top -= 16
        rh = (h - (y - top)) / 6 if h else cw * 0.78
        for r, week in enumerate(rows):
            for i, d in enumerate(week):
                if d.month != m:
                    continue
                cx, cy = x + cw * i, top - rh * (r + 1)
                if highlight and d == highlight:
                    self.rrect(cx + cw / 2 - 8, cy + rh / 2 - 8, 16, 16, 8, fill=self.t.accent)
                    col = self.t.page
                else:
                    col = self.t.ink
                self.text(cx + cw / 2, cy + rh / 2 - 3, str(d.day), "Sans", 8.5, col, align="center")
                if day_dest:
                    self.link(cx + 1, cy + 1, cw - 2, rh - 2, day_dest(d))
        return y - (top - rh * len(rows))


# ---------------------------------------------------------------- shared section helpers
def habit_grid(p: Planner, x, y, w, h, days=31, rows=8, label="Habit tracker"):
    p.rrect(x, y, w, h, 14, fill=p.t.soft)
    p.text(x + 16, y + h - 26, label.upper(), "SansB", 9.5, p.t.muted)
    name_w = 150
    gx = x + 16 + name_w
    cw = (w - 32 - name_w) / days
    top = y + h - 44
    for dday in range(days):
        p.text(gx + cw * dday + cw / 2, top, str(dday + 1), "Sans", 7, p.t.muted, align="center")
    rh = (top - 8 - (y + 12)) / rows
    for r in range(rows):
        ry = top - 8 - (r + 1) * rh
        p.hline(x + 16, x + 16 + name_w - 10, ry + 4, w=0.7)
        for dday in range(days):
            s = min(cw, rh) - 5
            p.rrect(gx + cw * dday + (cw - s) / 2, ry + (rh - s) / 2, s, s, s / 3.5, stroke=p.t.line, sw=0.8)


def schedule(p: Planner, x, y, w, h, start=6, end=22, label="Schedule"):
    p.rrect(x, y, w, h, 14, fill=p.t.soft)
    p.text(x + 16, y + h - 26, label.upper(), "SansB", 9.5, p.t.muted)
    top = y + h - 40
    n = end - start + 1
    rh = (top - (y + 10)) / n
    for i in range(n):
        ry = top - (i + 1) * rh
        hr = start + i
        lbl = f"{(hr - 1) % 12 + 1}{'am' if hr < 12 else 'pm'}"
        p.text(x + 16, ry + rh - 14, lbl, "SansB", 8.5, p.t.muted)
        p.hline(x + 52, x + w - 14, ry + rh, w=0.8)
        p.hline(x + 52, x + w - 14, ry + rh / 2, p.t.line, 0.4)


def notes_section(p: Planner, kinds=("lined", "dotted", "grid", "blank", "cornell"), dest="notes", per=2):
    x, y, w, h = p.content
    with p.page(dest, title="Notes", kicker="Notes", active=dest):
        yy = y + h - 10
        for k in kinds:
            p.rrect(x, yy - 70, w, 62, 14, fill=p.t.soft)
            p.text(x + 20, yy - 44, f"{k.capitalize()} pages", "SansB", 15)
            p.text(x + w - 20, yy - 44, f"{per} pages  ›", "Sans", 12, p.t.muted, align="right")
            p.link(x, yy - 70, w, 62, f"{dest}_{k}_0")
            yy -= 80
        p.para(x, yy - 20, "Tip: duplicate any notes page in your app to add as many as you need. Copies keep the tabs and links.",
               w, 12, 17)
    for k in kinds:
        for i in range(per):
            note_page(p, k, f"{dest}_{k}_{i}", active=dest, crumbs=[("Notes", dest), (f"{k.capitalize()} {i + 1}", None)])


def note_page(p: Planner, kind, dest, active=None, crumbs=None, title=None, kicker=None):
    x, y, w, h = p.content
    with p.page(dest, title=title or "", crumbs=crumbs, active=active, kicker=kicker):
        fill_notes(p, kind, x, y, w, h + 10)


def fill_notes(p: Planner, kind, x, y, w, h):
    if kind == "lined":
        p.lines(x, y, w, h, gap=30)
    elif kind == "dotted":
        p.dots(x, y, w, h, gap=22, r=1)
    elif kind == "grid":
        g = 20
        p.grid(x, y, w - (w % g), h - (h % g), g)
    elif kind == "cornell":
        p.rrect(x, y, w, h, 14, stroke=p.t.line, sw=1)
        p.vline(x + w * 0.28, y + 150, y + h, p.t.line, 1)
        p.hline(x, x + w, y + 150, p.t.line, 1)
        p.text(x + 14, y + h - 20, "CUES", "SansB", 9, p.t.muted)
        p.text(x + w * 0.28 + 14, y + h - 20, "NOTES", "SansB", 9, p.t.muted)
        p.text(x + 14, y + 128, "SUMMARY", "SansB", 9, p.t.muted)
        p.lines(x + w * 0.28 + 12, y + 160, w * 0.72 - 24, h - 190, gap=28)
        p.lines(x + 14, y + 10, w - 28, 104, gap=26)
    elif kind == "music":
        yy = y + h - 30
        while yy - 32 > y:
            for k in range(5):
                p.hline(x, x + w, yy - k * 7, p.t.muted, 0.6)
            yy -= 72
