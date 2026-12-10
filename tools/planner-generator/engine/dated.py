"""Dated planners over any 12-month span (calendar year or academic year)."""
from __future__ import annotations

import calendar
import datetime as dt

from ddp import MONTHS, MON3, PORTRAIT, Planner

MKEY = lambda y, m: f"m{y}{m:02d}"  # noqa: E731
DKEY = lambda d: f"d{d:%Y%m%d}"    # noqa: E731


class Span:
    def __init__(self, start_year, start_month=1, months=12, week_start="monday"):
        self.months = []
        y, m = start_year, start_month
        for _ in range(months):
            self.months.append((y, m))
            m += 1
            if m > 12:
                y, m = y + 1, 1
        self.week_start = week_start
        self.first = dt.date(*self.months[0], 1)
        ly, lm = self.months[-1]
        self.last = dt.date(ly, lm, calendar.monthrange(ly, lm)[1])
        off = self.first.weekday() if week_start == "monday" else (self.first.weekday() + 1) % 7
        ws = self.first - dt.timedelta(days=off)
        self.weeks = []
        while ws <= self.last:
            self.weeks.append(ws)
            ws += dt.timedelta(days=7)
        self.week_of = {ws + dt.timedelta(days=k): i for i, ws in enumerate(self.weeks) for k in range(7)}
        self.label = (str(start_year) if start_month == 1 else f"{start_year}–{str(ly)[-2:]}")

    def inside(self, d):
        return self.first <= d <= self.last


def dated_planner(path, theme, span: Span, title, size=PORTRAIT, weekly_style="boxes", dailies=True,
                  sections=(), notes=True, edition=None, cover_sub=None, meta=None, cover_year=None,
                  week_extra=None):
    """sections: list of (tab_label, dest, builder(p, dest, active)) appended after the calendar."""
    tabs = [(span.label, "year")] + [(MON3[m - 1], MKEY(y, m)) for (y, m) in span.months]
    tabs += [(lbl, dest) for (lbl, dest, _) in sections]
    if notes:
        tabs.append(("NOTES", "notes"))
    p = Planner(path, theme, size, tabs=tabs, title=title, subject=(meta or {}).get("subject", ""),
                keywords=(meta or {}).get("keywords", ""))
    p.span = span
    dd = DKEY if dailies else (lambda d: f"w{span.week_of[d]}")

    p.cover(title.replace(str(cover_year or ""), "").strip() if cover_year else title,
            cover_sub or ("Monday start" if span.week_start == "monday" else "Sunday start") + " · hyperlinked",
            cover_year, edition=edition)
    p.how_to()
    year_overview(p, span, dd)
    year_goals(p, span)
    placed = set()
    for (y, m) in span.months:
        month_page(p, span, y, m, dd)
        month_review(p, span, y, m)
        for wi, ws in enumerate(span.weeks):
            if wi in placed:
                continue
            anchor = max(ws, span.first)
            if (anchor.year, anchor.month) == (y, m):
                placed.add(wi)
                week_page(p, span, wi, dd, weekly_style, week_extra)
                if dailies:
                    for k in range(7):
                        d = ws + dt.timedelta(days=k)
                        if span.inside(d):
                            day_page(p, span, d)
    for (lbl, dest, builder) in sections:
        builder(p, dest, dest)
    if notes:
        from ddp import notes_section
        notes_section(p)
    return p.save()


def year_overview(p, span, dd):
    x, y, w, h = p.content
    with p.page("year", title=f"{span.label} at a glance", kicker="Overview", active="year"):
        cols, rows = (3, 4) if p.W < p.H else (4, 3)
        gw, gh = (w - 20 * (cols - 1)) / cols, (h - 16 * (rows - 1)) / rows
        for i, (yy, m) in enumerate(span.months):
            r, ci = divmod(i, cols)
            bx, by = x + ci * (gw + 20), y + h - (r + 1) * gh - r * 16
            p.rrect(bx, by, gw, gh, 14, fill=p.t.soft)
            p.mini_month(bx + 14, by + gh - 8, gw - 28, yy, m, span.week_start,
                         day_dest=lambda d: dd(d) if span.inside(d) else None, title_dest=MKEY(yy, m), h=gh - 20)


def year_goals(p, span):
    x, y, w, h = p.content
    with p.page("goals", title=f"{span.label} goals & vision", active="year",
                crumbs=[(span.label, "year"), ("Goals", None)]):
        half = (w - 20) / 2
        top_h = min(250, h * 0.3)
        p.box(x, y + h - top_h, w, top_h, "My word for the year / vision", content="lines")
        areas = ["Health & energy", "Career & money", "Relationships", "Growth & fun"]
        bh = (h - top_h - 20 - 20) / 2
        for i, a in enumerate(areas):
            r, ci = divmod(i, 2)
            p.box(x + ci * (half + 20), y + h - top_h - 20 - (r + 1) * bh - r * 20, half, bh, a, content="check")


def _nav_month(span, y, m):
    i = span.months.index((y, m))
    prev = MKEY(*span.months[i - 1]) if i > 0 else "year"
    nxt = MKEY(*span.months[i + 1]) if i < len(span.months) - 1 else None
    return prev, nxt


def month_page(p, span, y, m, dd):
    x, yb, w, h = p.content
    with p.page(MKEY(y, m), title=f"{MONTHS[m - 1]} {y}", crumbs=[(span.label, "year"), (MONTHS[m - 1], None)],
                active=MKEY(y, m), nav=_nav_month(span, y, m)):
        rows = p.month_matrix(y, m, span.week_start)
        wn = 34
        gx, gw = x + wn, w - wn
        cw = gw / 7
        gh = h * (0.70 if p.W < p.H else 0.74)
        top = yb + h
        for i, d in enumerate(p.dow_labels(span.week_start)):
            p.text(gx + cw * i + 8, top - 14, d.upper(), "SansB", 9.5, p.t.muted)
        top -= 24
        rh = (gh - 24) / len(rows)
        for r, week in enumerate(rows):
            ry = top - (r + 1) * rh
            wk = next((d for d in week if span.inside(d)), None)
            if wk is not None:
                wi = span.week_of[wk]
                p.rrect(x, ry + 4, wn - 8, rh - 8, 8, fill=p.t.soft)
                p.c.saveState()
                p.c.translate(x + (wn - 8) / 2 + 3, ry + rh / 2)
                p.c.rotate(90)
                p.text(0, 0, f"WK {wi + 1}", "SansB", 8, p.t.muted, align="center")
                p.c.restoreState()
                p.link(x, ry + 4, wn - 8, rh - 8, f"w{wi}")
            for i, d in enumerate(week):
                cx = gx + cw * i
                inm = d.month == m
                p.rrect(cx + 2, ry + 2, cw - 4, rh - 4, 8, fill=p.t.soft if inm else None,
                        stroke=None if inm else p.t.line, sw=0.6)
                if inm:
                    p.text(cx + 10, ry + rh - 20, str(d.day), "SansB", 12, p.t.ink)
                    p.link(cx + 2, ry + rh - 30, 34, 28, dd(d))
        bh = h - gh - 16
        third = (w - 32) / 3
        p.box(x, yb, third, bh, "Focus", content="lines", gap=24)
        p.box(x + third + 16, yb, third, bh, "Important dates", content="lines", gap=24)
        p.box(x + 2 * (third + 16), yb, third, bh, "To do", content="check", gap=24)


def month_review(p, span, y, m):
    from ddp import habit_grid
    x, yb, w, h = p.content
    with p.page(MKEY(y, m) + "r", title=f"{MONTHS[m - 1]} plan & habits",
                crumbs=[(span.label, "year"), (MONTHS[m - 1], MKEY(y, m)), ("Plan & habits", None)], active=MKEY(y, m)):
        half = (w - 20) / 2
        top_h = min(220, h * 0.27)
        p.box(x, yb + h - top_h, half, top_h, "Goals this month", content="check")
        p.box(x + half + 20, yb + h - top_h, half, top_h, "Wins & gratitude", content="lines")
        bot_h = min(200, h * 0.24)
        habit_grid(p, x, yb + bot_h + 20, w, h - top_h - bot_h - 40, calendar.monthrange(y, m)[1])
        p.box(x, yb, w, bot_h, "Reflection: what worked, what to change", content="lines")


def week_page(p, span, wi, dd, style="boxes", extra=None):
    x, y, w, h = p.content
    ws = span.weeks[wi]
    we = ws + dt.timedelta(days=6)
    anchor = max(ws, span.first)
    my, mm = anchor.year, anchor.month
    rng = f"{ws:%b} {ws.day} – {we:%b} {we.day}"
    with p.page(f"w{wi}", title=f"Week {wi + 1}", crumbs=[(span.label, "year"), (MONTHS[mm - 1], MKEY(my, mm)), (rng, None)],
                active=MKEY(my, mm), nav=(f"w{wi - 1}" if wi > 0 else None, f"w{wi + 1}" if wi < len(span.weeks) - 1 else None)):
        days = [ws + dt.timedelta(days=k) for k in range(7)]
        if style == "vertical":
            cw = (w - 6 * 8) / 7
            bottom = 200 if p.W < p.H else 150
            colh = h - bottom - 14
            for i, d in enumerate(days):
                cx = x + i * (cw + 8)
                p.rrect(cx, y + bottom + 14, cw, colh, 12, fill=p.t.soft)
                p.text(cx + 10, y + bottom + 14 + colh - 22, d.strftime("%a").upper(), "SansB", 9, p.t.muted)
                p.text(cx + 10, y + bottom + 14 + colh - 50, str(d.day), "Disp", 22, p.t.ink if span.inside(d) else p.t.muted)
                if span.inside(d):
                    p.link(cx, y + bottom + 14 + colh - 58, cw, 58, dd(d))
                p.checklist(cx + 8, y + bottom + 24, cw - 16, colh - 74, gap=26)
            third = (w - 32) / 3
            p.box(x, y, third, bottom, "Weekly focus", content="check", gap=24)
            p.box(x + third + 16, y, third, bottom, "Habits", content="dots", gap=24)
            p.box(x + 2 * (third + 16), y, third, bottom, "Notes", content="lines", gap=24)
        elif style == "lesson":
            lesson_grid(p, x, y, w, h, days[:5], subjects=extra or ["Lesson / topic", "Objectives", "Activities", "Materials", "Homework / notes"])
        else:
            cols = 2 if p.W < p.H else 4
            rows = 4 if p.W < p.H else 2
            bw = (w - 16 * (cols - 1)) / cols
            bh = (h - 14 * (rows - 1)) / rows
            for i, d in enumerate(days + [None]):
                r, ci = divmod(i, cols)
                bx, by = x + ci * (bw + 16), y + h - (r + 1) * bh - r * 14
                if d is None:
                    p.box(bx, by, bw, bh, "This week's focus", content="check", gap=24)
                    continue
                p.rrect(bx, by, bw, bh, 14, fill=p.t.soft)
                p.text(bx + 16, by + bh - 30, str(d.day), "Disp", 24, p.t.ink if span.inside(d) else p.t.muted)
                p.text(bx + 16 + p.width(str(d.day), "Disp", 24) + 10, by + bh - 27, d.strftime("%A").upper(), "SansB", 9.5, p.t.muted)
                if span.inside(d):
                    p.link(bx, by + bh - 40, bw, 40, dd(d))
                p.lines(bx + 16, by + 8, bw - 32, bh - 50, gap=24)


def lesson_grid(p, x, y, w, h, days, subjects):
    rw = 110
    cw = (w - rw) / len(days)
    p.rrect(x, y, w, h, 14, fill=p.t.soft)
    top = y + h
    for i, d in enumerate(days):
        p.text(x + rw + cw * i + 10, top - 24, f"{d:%a}".upper(), "SansB", 9.5, p.t.muted)
        p.text(x + rw + cw * i + 10, top - 46, f"{d:%b} {d.day}", "Disp", 15)
    top -= 60
    rh = (top - y - 10) / len(subjects)
    for r, s in enumerate(subjects):
        ry = top - (r + 1) * rh
        p.hline(x + 10, x + w - 10, ry + rh, p.t.line, 1)
        p.para(x + 14, ry + rh - 18, s.upper(), rw - 20, 8.5, 12, "SansB", p.t.muted)
        for i in range(len(days)):
            p.vline(x + rw + cw * i, ry, ry + rh, p.t.line, 0.8)


def day_page(p, span, d):
    from ddp import schedule
    x, y, w, h = p.content
    wi = span.week_of[d]
    prev_d, next_d = d - dt.timedelta(days=1), d + dt.timedelta(days=1)
    land = p.W > p.H
    with p.page(DKEY(d), title=f"{d:%A}, {d:%B} {d.day}",
                crumbs=[(span.label, "year"), (MONTHS[d.month - 1], MKEY(d.year, d.month)), (f"Week {wi + 1}", f"w{wi}")],
                active=MKEY(d.year, d.month),
                nav=(DKEY(prev_d) if span.inside(prev_d) else None, DKEY(next_d) if span.inside(next_d) else None)):
        lw = w * (0.40 if land else 0.52)
        schedule(p, x, y, lw, h)
        rx, rw = x + lw + 18, w - lw - 18
        if land:
            colw = (rw - 16) / 2
            mh = 170
            p.rrect(rx, y + h - mh, colw, mh, 14, fill=p.t.soft)
            p.mini_month(rx + 14, y + h - 10, colw - 28, d.year, d.month, span.week_start,
                         day_dest=lambda q: DKEY(q) if span.inside(q) else None,
                         title_dest=MKEY(d.year, d.month), highlight=d, h=mh - 20)
            p.box(rx, y, colw, h - mh - 14, "Top priorities", content="check", gap=30)
            p.box(rx + colw + 16, y + h * 0.45, colw, h * 0.55, "To do", content="check", gap=26)
            p.box(rx + colw + 16, y, colw, h * 0.45 - 14, "Notes", content="lines", gap=24)
            return
        mh = 170
        p.rrect(rx, y + h - mh, rw, mh, 14, fill=p.t.soft)
        p.mini_month(rx + 14, y + h - 10, rw - 28, d.year, d.month, span.week_start,
                     day_dest=lambda q: DKEY(q) if span.inside(q) else None, title_dest=MKEY(d.year, d.month),
                     highlight=d, h=mh - 20)
        yy = y + h - mh - 14
        p.box(rx, yy - 150, rw, 150, "Top 3 priorities", content="check", gap=34)
        yy -= 164
        p.box(rx, yy - 240, rw, 240, "To do", content="check", gap=26)
        yy -= 254
        wh = 70
        p.box(rx, y + wh + 14, rw, yy - (y + wh + 14), "Notes", content="lines", gap=24)
        p.rrect(rx, y, rw, wh, 14, fill=p.t.soft)
        p.text(rx + 16, y + wh - 24, "WATER · MOOD", "SansB", 9.5, p.t.muted)
        for k in range(8):
            p.rrect(rx + 16 + k * 17, y + 14, 11, 18, 4, stroke=p.t.tabs[6], sw=1)
        for k in range(5):
            p.stroke(p.t.tabs[k * 2], 1.2)
            p.c.circle(rx + rw - 20 - k * 19, y + 23, 7, stroke=1, fill=0)
