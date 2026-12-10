"""Page templates for non-calendar planners + a tabbed section-planner builder.

Every template has the signature  fn(p, dest, active, crumbs, title, **kw).
"""
from __future__ import annotations

import math

from ddp import PORTRAIT, Planner, fill_notes, habit_grid, schedule


# ---------------------------------------------------------------- generic helpers
def table(p: Planner, x, y, w, h, headers, fracs, label=None, row_h=30, checks=(), fill=True):
    """Ruled table. `checks` = column indexes rendered as checkboxes."""
    if fill:
        p.rrect(x, y, w, h, 14, fill=p.t.soft)
    top = y + h - 12
    if label:
        p.text(x + 16, top - 14, label.upper(), "SansB", 9.5, p.t.muted)
        top -= 28
    tot = sum(fracs)
    xs = [x + 12]
    for f in fracs:
        xs.append(xs[-1] + (w - 24) * f / tot)
    for i, hd in enumerate(headers):
        size = p.fit(hd.upper(), "SansB", 8.5, xs[i + 1] - xs[i] - 8)
        p.text(xs[i] + 4, top - 12, hd.upper(), "SansB", size, p.t.accent)
    top -= 20
    p.hline(x + 12, x + w - 12, top, p.t.muted, 0.8)
    yy = top
    n = 0
    while yy - row_h > y + 8:
        yy -= row_h
        p.hline(x + 12, x + w - 12, yy, p.t.line, 0.7)
        for ci in checks:
            cx = (xs[ci] + xs[ci + 1]) / 2 - 5.5
            p.checkbox(cx, yy + row_h / 2 - 5.5)
        n += 1
    for xi in xs[1:-1]:
        p.vline(xi, yy, top, p.t.line, 0.6)
    return n


def stack(p: Planner, x, y, w, h, parts, gap=16):
    """Split a column vertically by weights: parts = [(weight, fn(x,y,w,h))]."""
    tot = sum(wt for wt, _ in parts)
    avail = h - gap * (len(parts) - 1)
    yy = y + h
    for wt, fn in parts:
        ph = avail * wt / tot
        fn(x, yy - ph, w, ph)
        yy -= ph + gap


def cols(p: Planner, x, y, w, h, parts, gap=16):
    tot = sum(wt for wt, _ in parts)
    avail = w - gap * (len(parts) - 1)
    xx = x
    for wt, fn in parts:
        pw = avail * wt / tot
        fn(xx, y, pw, h)
        xx += pw + gap


def B(p, label, content="lines", gap=26):
    return lambda x, y, w, h: p.box(x, y, w, h, label, content=content, gap=gap)


def T(p, label, headers, fracs, row_h=30, checks=()):
    return lambda x, y, w, h: table(p, x, y, w, h, headers, fracs, label, row_h, checks)


def field_row(p, x, y, w, labels):
    """Inline 'Label: ______' fields across one row."""
    each = w / len(labels)
    for i, lb in enumerate(labels):
        lx = x + i * each
        p.text(lx, y + 4, lb.upper(), "SansB", 8.5, p.t.muted)
        lw = p.width(lb.upper(), "SansB", 8.5) + 8
        p.hline(lx + lw, lx + each - 14, y + 2, p.t.muted, 0.7)


# ---------------------------------------------------------------- simple pages
def pg_notes(p, dest, active, crumbs, title, kind="lined"):
    x, y, w, h = p.content
    with p.page(dest, title=title, crumbs=crumbs, active=active):
        fill_notes(p, kind, x, y, w, h)


def pg_undated_day(p, dest, active, crumbs, title, prev=None, nxt=None):
    x, y, w, h = p.content
    with p.page(dest, title=title, crumbs=crumbs, active=active, nav=(prev, nxt)):
        field_row(p, x, y + h - 6, w, ["Date", "Weather"])
        h -= 28
        lw = w * 0.52
        schedule(p, x, y, lw, h)
        rx, rw = x + lw + 18, w - lw - 18
        stack(p, rx, y, rw, h, [(1.1, B(p, "Top 3 priorities", "check", 34)), (1.7, B(p, "To do", "check", 26)),
                                 (1.6, B(p, "Notes", "lines", 24)), (0.6, B(p, "Gratitude", "lines", 24))], gap=14)


def pg_undated_week(p, dest, active, crumbs, title, prev=None, nxt=None):
    x, y, w, h = p.content
    days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
    with p.page(dest, title=title, crumbs=crumbs, active=active, nav=(prev, nxt)):
        field_row(p, x, y + h - 6, w * 0.6, ["Week of"])
        h -= 28
        bw, bh = (w - 16) / 2, (h - 42) / 4
        for i, d in enumerate(days + [None]):
            r, c = divmod(i, 2)
            bx, by = x + c * (bw + 16), y + h - (r + 1) * bh - r * 14
            if d:
                p.box(bx, by, bw, bh, d, "lines", 24)
            else:
                p.box(bx, by, bw, bh, "Focus this week", "check", 24)


def pg_habit_month(p, dest, active, crumbs, title, rows=12):
    x, y, w, h = p.content
    with p.page(dest, title=title, crumbs=crumbs, active=active):
        field_row(p, x, y + h - 6, w * 0.6, ["Month"])
        habit_grid(p, x, y + 190, w, h - 220, 31, rows)
        p.box(x, y, w, 174, "Notes & rewards", "lines", 24)


def pg_year_pixels(p, dest, active, crumbs, title, legend=("Amazing", "Good", "Okay", "Low", "Rough")):
    x, y, w, h = p.content
    with p.page(dest, title=title, crumbs=crumbs, active=active):
        p.rrect(x, y, w, h, 14, fill=p.t.soft)
        lx = x + 16
        for i, lab in enumerate(legend):
            p.rrect(lx, y + h - 34, 16, 16, 4, fill=p.t.tabs[i * 2 % 12])
            p.text(lx + 22, y + h - 30, lab, "Sans", 10)
            lx += p.width(lab, "Sans", 10) + 52
        gx, gy, gw, gh = x + 40, y + 16, w - 56, h - 90
        cw, rh = gw / 12, gh / 31
        for m, ml in enumerate("JFMAMJJASOND"):
            p.text(gx + cw * m + cw / 2, y + h - 66, ml, "SansB", 10, p.t.muted, align="center")
        for d in range(31):
            p.text(x + 24, gy + gh - rh * (d + 1) + rh / 2 - 3, str(d + 1), "Sans", 7.5, p.t.muted, align="center")
            for m in range(12):
                p.rrect(gx + cw * m + 3, gy + gh - rh * (d + 1) + 2, cw - 6, rh - 4, 3, fill=p.t.page, stroke=p.t.line, sw=0.6)


# ---------------------------------------------------------------- budget & money
def pg_budget_month(p, dest, active, crumbs, title):
    x, y, w, h = p.content
    with p.page(dest, title=title, crumbs=crumbs, active=active):
        field_row(p, x, y + h - 6, w, ["Month", "Starting balance"])
        h -= 28
        half = (w - 16) / 2

        def left(lx, ly, lw, lh):
            stack(p, lx, ly, lw, lh, [(1, T(p, "Income", ["Source", "Expected", "Actual"], [2, 1, 1])),
                                      (1.6, T(p, "Fixed bills", ["Bill", "Due", "Amount", "Paid"], [2, .8, 1, .6], checks=(3,)))])

        def right(rx, ry, rw, rh):
            stack(p, rx, ry, rw, rh, [(1.9, T(p, "Spending", ["Category", "Budget", "Actual", "+/-"], [2, 1, 1, .8])),
                                      (0.7, summary_box)])

        def summary_box(sx, sy, sw, sh):
            p.rrect(sx, sy, sw, sh, 14, fill=p.t.soft)
            p.text(sx + 16, sy + sh - 26, "SUMMARY", "SansB", 9.5, p.t.muted)
            for i, lb in enumerate(["Total income", "Total expenses", "Saved / invested", "Left over"]):
                yy = sy + sh - 52 - i * ((sh - 60) / 4)
                p.text(sx + 16, yy, lb, "Sans", 11)
                p.hline(sx + sw * 0.55, sx + sw - 16, yy - 2, p.t.muted, 0.7)
        cols(p, x, y, w, h, [(1, left), (1, right)])


def pg_bill_tracker(p, dest, active, crumbs, title):
    x, y, w, h = p.content
    with p.page(dest, title=title, crumbs=crumbs, active=active):
        months = "JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC".split()
        table(p, x, y, w, h, ["Bill", "Due", "Amt"] + months, [3, 1, 1.2] + [0.62] * 12, None, 34, checks=tuple(range(3, 15)))


def pg_expense_log(p, dest, active, crumbs, title):
    x, y, w, h = p.content
    with p.page(dest, title=title, crumbs=crumbs, active=active):
        field_row(p, x, y + h - 6, w, ["Month", "Budget"])
        table(p, x, y, w, h - 28, ["Date", "Description", "Category", "Method", "Amount"], [0.8, 2.6, 1.3, 1, 1], None, 30)


def pg_savings_goal(p, dest, active, crumbs, title):
    x, y, w, h = p.content
    with p.page(dest, title=title, crumbs=crumbs, active=active):
        field_row(p, x, y + h - 6, w, ["Saving for", "Goal $", "By"])
        h -= 28
        jw = w * 0.36
        p.rrect(x, y, jw, h, 14, fill=p.t.soft)
        p.text(x + 16, y + h - 26, "COLOR AS YOU SAVE", "SansB", 9.5, p.t.muted)
        seg = 20
        sh = (h - 70) / seg
        for i in range(seg):
            sy = y + 20 + i * sh
            p.rrect(x + jw * 0.25, sy, jw * 0.5, sh - 4, 6, stroke=p.t.accent, sw=0.9)
            p.text(x + jw * 0.25 - 8, sy + sh / 2 - 5, f"{(i + 1) * 5}%", "Sans", 8, p.t.muted, align="right")
        table(p, x + jw + 16, y, w - jw - 16, h, ["Date", "Deposit", "Total"], [1, 1, 1], "Deposits", 30)


def pg_sinking_funds(p, dest, active, crumbs, title):
    x, y, w, h = p.content
    with p.page(dest, title=title, crumbs=crumbs, active=active):
        bw, bh = (w - 16) / 2, (h - 32) / 3
        for i in range(6):
            r, c = divmod(i, 2)
            bx, by = x + c * (bw + 16), y + h - (r + 1) * bh - r * 16
            p.rrect(bx, by, bw, bh, 14, fill=p.t.soft)
            field_row(p, bx + 16, by + bh - 30, bw - 20, ["Fund", "Goal"])
            for k in range(20):
                rr, cc = divmod(k, 10)
                s = (bw - 32 - 9 * 6) / 10
                p.rrect(bx + 16 + cc * (s + 6), by + bh - 70 - rr * (s + 8), s, s, 5, stroke=p.t.tabs[i * 2 % 12], sw=1.2)
            p.text(bx + 16, by + 16, "Each box = goal ÷ 20", "Sans", 8.5, p.t.muted)


def pg_debt_overview(p, dest, active, crumbs, title):
    x, y, w, h = p.content
    with p.page(dest, title=title, crumbs=crumbs, active=active):
        def strategy(sx, sy, sw, sh):
            p.rrect(sx, sy, sw, sh, 14, fill=p.t.soft)
            p.text(sx + 16, sy + sh - 26, "PICK YOUR METHOD", "SansB", 9.5, p.t.muted)
            half = (sw - 48) / 2
            for i, (name, body) in enumerate([
                ("Snowball", "List debts from smallest to largest balance. Pay minimums on all, put every extra dollar on the smallest. Quick wins keep you motivated."),
                ("Avalanche", "List debts from highest to lowest interest rate. Pay minimums on all, put extra on the highest rate. Saves the most interest over time.")]):
                bx = sx + 16 + i * (half + 16)
                p.checkbox(bx, sy + sh - 56)
                p.text(bx + 18, sy + sh - 55, name, "SansB", 13)
                p.para(bx, sy + sh - 78, body, half, 10.5, 15)
        stack(p, x, y, w, h, [(1, strategy), (2.4, T(p, "My debts", ["Order", "Creditor", "Balance", "Rate %", "Min. payment", "Due"],
                                                    [0.6, 2, 1.1, 0.8, 1.1, 0.7], 32))])


def pg_debt_tracker(p, dest, active, crumbs, title):
    x, y, w, h = p.content
    with p.page(dest, title=title, crumbs=crumbs, active=active):
        field_row(p, x, y + h - 6, w, ["Debt", "Starting balance", "Rate"])
        h -= 28
        gh = h * 0.42
        p.rrect(x, y + h - gh, w, gh, 14, fill=p.t.soft)
        p.text(x + 16, y + h - 26, "COLOR ONE BOX FOR EVERY 1% PAID OFF", "SansB", 9.5, p.t.muted)
        n, perrow = 100, 20
        s = (w - 32 - (perrow - 1) * 5) / perrow
        for k in range(n):
            r, c = divmod(k, perrow)
            p.rrect(x + 16 + c * (s + 5), y + h - 50 - (r + 1) * (s + 6), s, s, 4, stroke=p.t.accent, sw=0.9)
            p.text(x + 16 + c * (s + 5) + s / 2, y + h - 50 - (r + 1) * (s + 6) + s / 2 - 3, str(k + 1), "Sans", 6.5, p.t.muted, align="center")
        table(p, x, y, w, h - gh - 16, ["Date", "Payment", "Interest", "New balance"], [1, 1, 1, 1.2], "Payment log", 30)


def pg_net_worth(p, dest, active, crumbs, title):
    x, y, w, h = p.content
    with p.page(dest, title=title, crumbs=crumbs, active=active):
        field_row(p, x, y + h - 6, w, ["Date", "Net worth"])
        h -= 28
        cols(p, x, y, w, h, [(1, T(p, "Assets", ["What I own", "Value"], [2, 1], 32)),
                             (1, T(p, "Liabilities", ["What I owe", "Balance"], [2, 1], 32))])


def pg_paycheck(p, dest, active, crumbs, title):
    x, y, w, h = p.content
    with p.page(dest, title=title, crumbs=crumbs, active=active):
        bw, bh = (w - 16) / 2, (h - 16) / 2
        for i in range(4):
            r, c = divmod(i, 2)
            bx, by = x + c * (bw + 16), y + h - (r + 1) * bh - r * 16
            p.rrect(bx, by, bw, bh, 14, fill=p.t.soft)
            field_row(p, bx + 16, by + bh - 30, bw - 24, ["Payday", "Amount"])
            table(p, bx, by, bw, bh - 44, ["Pay from this check", "Amount", "✓"], [2.4, 1, 0.5], None, 28, checks=(2,), fill=False)


def pg_challenge(p, dest, active, crumbs, title, amounts=(), per_row=10, unit="$", note=""):
    x, y, w, h = p.content
    total = sum(amounts)
    with p.page(dest, title=title, crumbs=crumbs, active=active):
        p.rrect(x, y + h - 64, w, 64, 14, fill=p.t.soft)
        tot_s = f"${total:,.2f}" if any(a != int(a) for a in amounts) else f"${int(total):,}"
        head = f"Save {tot_s} in {len(amounts)} steps" if total else f"{len(amounts)} boxes to color"
        p.text(x + 18, y + h - 40, head, "SansB", 16)
        p.text(x + w - 18, y + h - 40, "Color a box each time you save" if total else "Color one box at a time",
               "Sans", 11, p.t.muted, align="right")
        if note:
            p.text(x + 18, y + h - 56, note, "Sans", 9.5, p.t.muted)
        rows = math.ceil(len(amounts) / per_row)
        gh = h - 84
        s = min((w - (per_row - 1) * 8) / per_row, (gh - (rows - 1) * 8) / rows)
        gx = x + (w - (per_row * s + (per_row - 1) * 8)) / 2
        for k, a in enumerate(amounts):
            r, c = divmod(k, per_row)
            bx, by = gx + c * (s + 8), y + gh - (r + 1) * s - r * 8
            p.rrect(bx, by, s, s, min(12, s / 3), stroke=p.t.tabs[(k // per_row) % 12], sw=1.4, fill=p.t.page)
            lab = (f"{unit}{a:,.2f}" if a != int(a) else f"{unit}{int(a):,}") if total else str(k + 1)
            size = p.fit(lab, "SansB", min(14, s / 3), s - 6)
            p.text(bx + s / 2, by + s / 2 - size / 3, lab, "SansB", size, p.t.ink, align="center")


CHALLENGES = [
    ("52-Week Challenge", [float(i) for i in range(1, 53)], 8, "Week 1 save $1, week 2 save $2… week 52 save $52."),
    ("$1,000 in 100 Days", [10.0] * 100, 10, "Save $10 a day for 100 days."),
    ("$5,000 Savings Grid", [25.0] * 40 + [50.0] * 40 + [100.0] * 20, 10, "Mix of $25, $50 and $100 boxes."),
    ("100 Envelope Challenge", [float(i) for i in range(1, 101)], 10, "Pick a random envelope number each day and save that amount."),
    ("$10,000 Challenge", [100.0] * 100, 10, "100 deposits of $100."),
    ("$500 Quick Win", [10.0] * 50, 10, "50 small deposits of $10."),
    ("$2,000 Holiday Fund", [20.0] * 100, 10, "Start in January, finish before December."),
    ("26-Week Biweekly", [float(i * 10) for i in range(1, 27)], 6, "Every payday add $10 more than last time."),
    ("Penny Challenge (365 days)", [round(i / 100, 2) for i in range(1, 366)], 20, "Day 1 save 1¢, day 365 save $3.65."),
    ("$3,000 Emergency Fund", [30.0] * 100, 10, "Your safety net, $30 at a time."),
    ("$1,500 Vacation Fund", [15.0] * 100, 10, "Color one box for every $15 saved."),
    ("No-Spend Month", [0.0] * 31, 7, "Color each day you spend only on essentials."),
]


# ---------------------------------------------------------------- journals & reading
def pg_prompt(p, dest, active, crumbs, title, prompt="", day=None, prev=None, nxt=None):
    x, y, w, h = p.content
    with p.page(dest, title=title, crumbs=crumbs, active=active, nav=(prev, nxt)):
        p.rrect(x, y + h - 120, w, 120, 16, fill=p.t.soft)
        p.text(x + 20, y + h - 30, "TODAY'S PROMPT", "SansB", 9.5, p.t.accent)
        yy = p.para(x + 20, y + h - 58, prompt, w - 40, 17, 23, "DispI", p.t.ink)
        del yy
        p.text(x, y + h - 150, "Date: ______________", "SansB", 10, p.t.muted)
        p.lines(x, y + 210, w, h - 380, gap=30)
        p.box(x, y, w, 190, "Three things I'm grateful for", "lines", 40)


def pg_book_review(p, dest, active, crumbs, title):
    x, y, w, h = p.content
    with p.page(dest, title=title, crumbs=crumbs, active=active):
        p.rrect(x, y + h - 250, 170, 250, 14, stroke=p.t.line, sw=1)
        p.text(x + 85, y + h - 130, "book cover", "Sans", 10, p.t.muted, align="center")
        rx = x + 190
        for i, lb in enumerate(["Title", "Author", "Genre", "Started", "Finished", "Format"]):
            field_row(p, rx, y + h - 20 - i * 38, w - 190, [lb])
        p.text(rx, y + h - 250 + 6, "RATING", "SansB", 8.5, p.t.muted)
        for k in range(5):
            star(p, rx + 70 + k * 30, y + h - 250 + 10, 11, p.t.tabs[2])
        stack(p, x, y, w, h - 270, [(0.8, B(p, "Favorite quote", "lines", 26)), (2, B(p, "My thoughts", "lines", 26)),
                                     (0.6, B(p, "Would I recommend it? To whom?", "lines", 26))])


def star(p, cx, cy, r, col):
    pts = []
    for i in range(10):
        ang = math.pi / 2 + i * math.pi / 5
        rr = r if i % 2 == 0 else r * 0.45
        pts.append((cx + rr * math.cos(ang), cy + rr * math.sin(ang)))
    path = p.c.beginPath()
    path.moveTo(*pts[0])
    for pt in pts[1:]:
        path.lineTo(*pt)
    path.close()
    p.stroke(col, 1.2)
    p.c.drawPath(path, stroke=1, fill=0)


def pg_reading_log(p, dest, active, crumbs, title):
    x, y, w, h = p.content
    with p.page(dest, title=title, crumbs=crumbs, active=active):
        table(p, x, y, w, h, ["#", "Title", "Author", "Finished", "Rating", "Pages"], [0.4, 2.6, 1.6, 1, 0.9, 0.7], None, 32)


def pg_bookshelf(p, dest, active, crumbs, title, n=48):
    x, y, w, h = p.content
    with p.page(dest, title=title, crumbs=crumbs, active=active):
        p.text(x, y + h - 6, "Color a spine for every book you finish. Write the title along it.", "Sans", 11, p.t.muted)
        shelves = 4
        sh = (h - 40) / shelves
        per = n // shelves
        for s in range(shelves):
            by = y + (shelves - 1 - s) * sh + 10
            p.rrect(x, by - 8, w, 8, 3, fill=p.t.muted)
            bw = (w - 20) / per
            for k in range(per):
                hh = sh * (0.62 + 0.25 * ((k * 7 + s * 3) % 5) / 4)
                p.rrect(x + 10 + k * bw + 2, by, bw - 4, hh - 24, 4, stroke=p.t.tabs[(k + s) % 12], sw=1.4)


# ---------------------------------------------------------------- wellness, food, fitness
def pg_meal_week(p, dest, active, crumbs, title):
    x, y, w, h = p.content
    days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
    with p.page(dest, title=title, crumbs=crumbs, active=active):
        field_row(p, x, y + h - 6, w * 0.6, ["Week of"])
        h -= 28
        lw = w * 0.68
        p.rrect(x, y, lw, h, 14, fill=p.t.soft)
        meals = ["Breakfast", "Lunch", "Dinner", "Snacks"]
        dw = 52
        cw = (lw - dw - 24) / 4
        top = y + h - 14
        for i, m in enumerate(meals):
            p.text(x + 12 + dw + cw * i + 6, top - 12, m.upper(), "SansB", 8.5, p.t.accent)
        top -= 22
        rh = (top - y - 10) / 7
        for r, d in enumerate(days):
            ry = top - (r + 1) * rh
            p.hline(x + 12, x + lw - 12, ry + rh, p.t.line, 0.9)
            p.text(x + 18, ry + rh - 20, d.upper(), "SansB", 10)
            for i in range(1, 4):
                p.vline(x + 12 + dw + cw * i, ry + 6, ry + rh - 6, p.t.line, 0.6)
        grocery_list(p, x + lw + 16, y, w - lw - 16, h, compact=True)


def grocery_list(p, x, y, w, h, compact=False):
    cats = ["Produce", "Protein", "Dairy", "Pantry", "Frozen", "Other"] if compact else \
        ["Produce", "Meat & protein", "Dairy & eggs", "Bakery", "Pantry", "Frozen", "Drinks", "Household"]
    if compact:
        stack(p, x, y, w, h, [(1, B(p, c, "check", 22)) for c in cats], gap=10)
    else:
        bw, bh = (w - 16) / 2, (h - 48) / 4
        for i, c in enumerate(cats):
            r, cc = divmod(i, 2)
            p.box(x + cc * (bw + 16), y + h - (r + 1) * bh - r * 16, bw, bh, c, "check", 24)


def pg_grocery(p, dest, active, crumbs, title):
    x, y, w, h = p.content
    with p.page(dest, title=title, crumbs=crumbs, active=active):
        grocery_list(p, x, y, w, h)


def pg_recipe(p, dest, active, crumbs, title):
    x, y, w, h = p.content
    with p.page(dest, title=title, crumbs=crumbs, active=active):
        field_row(p, x, y + h - 6, w, ["Recipe", "Serves", "Time"])
        h -= 28
        cols(p, x, y, w, h, [(1, B(p, "Ingredients", "check", 26)), (1.6, B(p, "Method", "lines", 26))])


def pg_workout(p, dest, active, crumbs, title):
    x, y, w, h = p.content
    with p.page(dest, title=title, crumbs=crumbs, active=active):
        field_row(p, x, y + h - 6, w, ["Date", "Focus", "Duration"])
        h -= 28
        stack(p, x, y, w, h, [(2.4, T(p, "Strength", ["Exercise", "Set 1", "Set 2", "Set 3", "Set 4"], [2.4, 1, 1, 1, 1], 34)),
                              (0.9, T(p, "Cardio", ["Activity", "Time", "Distance", "Effort 1–10"], [2, 1, 1, 1], 30)),
                              (0.6, B(p, "How I felt", "lines", 26))])


def pg_wellness_month(p, dest, active, crumbs, title):
    x, y, w, h = p.content
    with p.page(dest, title=title, crumbs=crumbs, active=active):
        field_row(p, x, y + h - 6, w * 0.6, ["Month"])
        table(p, x, y, w, h - 28, ["Day", "Sleep (h)", "Water", "Steps", "Move", "Mood", "Self-care"],
              [0.5, 0.9, 1, 1, 0.9, 0.9, 2], None, (h - 28 - 60) / 31)


def pg_self_care(p, dest, active, crumbs, title):
    x, y, w, h = p.content
    ideas = ["Morning walk", "Read 20 pages", "Stretch / yoga", "Call a friend", "Bubble bath", "Journal",
             "Screen-free hour", "Cook something new", "Early night", "Declutter one drawer", "Listen to music",
             "Spend time outside", "Meditate 10 min", "Drink 8 glasses of water", "Write a thank-you note", "Try a new hobby"]
    with p.page(dest, title=title, crumbs=crumbs, active=active):
        bw, bh = (w - 3 * 14) / 4, (h - 3 * 14) / 4
        for i, idea in enumerate(ideas):
            r, c = divmod(i, 4)
            bx, by = x + c * (bw + 14), y + h - (r + 1) * bh - r * 14
            p.rrect(bx, by, bw, bh, 16, fill=p.t.tabs[i % 12])
            p.checkbox(bx + 14, by + bh - 28, 13, p.t.tab_ink)
            p.para(bx + 14, by + bh - 52, idea, bw - 28, 13, 17, "SansB", p.t.tab_ink)


# ---------------------------------------------------------------- student & teacher
def pg_timetable(p, dest, active, crumbs, title, periods=8):
    x, y, w, h = p.content
    days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]
    with p.page(dest, title=title, crumbs=crumbs, active=active):
        p.rrect(x, y, w, h, 14, fill=p.t.soft)
        tw = 70
        cw = (w - tw - 24) / 5
        top = y + h - 14
        for i, d in enumerate(days):
            p.rrect(x + 12 + tw + cw * i + 3, top - 30, cw - 6, 26, 8, fill=p.t.tabs[i * 2])
            p.text(x + 12 + tw + cw * i + cw / 2, top - 21, d.upper(), "SansB", 9, p.t.tab_ink, align="center")
        top -= 40
        rh = (top - y - 10) / periods
        for r in range(periods):
            ry = top - (r + 1) * rh
            p.text(x + 18, ry + rh - 18, f"Period {r + 1}", "SansB", 9, p.t.muted)
            p.text(x + 18, ry + rh - 32, "__:__", "Sans", 9, p.t.muted)
            for i in range(5):
                p.rrect(x + 12 + tw + cw * i + 3, ry + 3, cw - 6, rh - 6, 8, fill=p.t.page)


def pg_assignments(p, dest, active, crumbs, title):
    x, y, w, h = p.content
    with p.page(dest, title=title, crumbs=crumbs, active=active):
        table(p, x, y, w, h, ["Class", "Assignment", "Due", "Priority", "Done"], [1.3, 3, 0.9, 0.9, 0.6], None, 32, checks=(4,))


def pg_exam_countdown(p, dest, active, crumbs, title):
    x, y, w, h = p.content
    with p.page(dest, title=title, crumbs=crumbs, active=active):
        bw, bh = (w - 16) / 2, (h - 32) / 3
        for i in range(6):
            r, c = divmod(i, 2)
            bx, by = x + c * (bw + 16), y + h - (r + 1) * bh - r * 16
            p.rrect(bx, by, bw, bh, 14, fill=p.t.soft)
            field_row(p, bx + 16, by + bh - 30, bw - 24, ["Exam"])
            field_row(p, bx + 16, by + bh - 60, bw - 24, ["Date", "Room"])
            p.rrect(bx + bw - 86, by + 16, 70, 70, 35, stroke=p.t.accent, sw=1.4)
            p.text(bx + bw - 51, by + 46, "days", "Sans", 9, p.t.muted, align="center")
            p.text(bx + bw - 51, by + 32, "to go", "Sans", 9, p.t.muted, align="center")
            p.checklist(bx + 16, by + 12, bw - 120, bh - 84, gap=24)


def pg_study_session(p, dest, active, crumbs, title):
    x, y, w, h = p.content
    with p.page(dest, title=title, crumbs=crumbs, active=active):
        field_row(p, x, y + h - 6, w, ["Date", "Subject"])
        h -= 28

        def pomo(px, py, pw, ph):
            p.rrect(px, py, pw, ph, 14, fill=p.t.soft)
            p.text(px + 16, py + ph - 26, "FOCUS SESSIONS (25 MIN)", "SansB", 9.5, p.t.muted)
            for k in range(8):
                p.stroke(p.t.accent, 1.4)
                p.c.circle(px + 36 + k * ((pw - 60) / 7), py + ph / 2 - 10, min(18, (pw - 60) / 18), stroke=1, fill=0)
        stack(p, x, y, w, h, [(0.6, B(p, "Today's goal", "lines", 26)), (0.6, pomo), (1.4, B(p, "Topics to cover", "check", 26)),
                              (1.6, B(p, "Notes & questions for class", "lines", 26))])


def pg_revision(p, dest, active, crumbs, title):
    x, y, w, h = p.content
    with p.page(dest, title=title, crumbs=crumbs, active=active):
        field_row(p, x, y + h - 6, w * 0.6, ["Subject"])
        h -= 28
        p.rrect(x, y, w, h, 14, fill=p.t.soft)
        hd = ["Topic", "Confidence", "Review 1", "Review 2", "Review 3"]
        fr = [2.6, 1.6, .8, .8, .8]
        tot = sum(fr)
        xs = [x + 12]
        for f in fr:
            xs.append(xs[-1] + (w - 24) * f / tot)
        top = y + h - 14
        for i, t_ in enumerate(hd):
            p.text(xs[i] + 4, top - 12, t_.upper(), "SansB", 8.5, p.t.accent)
        top -= 22
        rh = 34
        yy = top
        while yy - rh > y + 8:
            yy -= rh
            p.hline(x + 12, x + w - 12, yy, p.t.line, 0.7)
            for k in range(5):
                p.stroke(p.t.tabs[k * 2], 1.1)
                p.c.circle(xs[1] + 14 + k * ((xs[2] - xs[1] - 24) / 4), yy + rh / 2, 6, stroke=1, fill=0)
            for ci in (2, 3, 4):
                p.checkbox((xs[ci] + xs[ci + 1]) / 2 - 5.5, yy + rh / 2 - 5.5)


def pg_grades(p, dest, active, crumbs, title, people=False):
    x, y, w, h = p.content
    with p.page(dest, title=title, crumbs=crumbs, active=active):
        if people:
            table(p, x, y, w, h, ["Student"] + [f"#{i}" for i in range(1, 11)] + ["Avg"], [2.6] + [0.6] * 10 + [0.7], None, 28)
        else:
            table(p, x, y, w, h, ["Class", "Assignment / test", "Weight", "Score", "Grade"], [1.4, 2.6, .8, .8, .8], None, 32)


def pg_contact_log(p, dest, active, crumbs, title):
    x, y, w, h = p.content
    with p.page(dest, title=title, crumbs=crumbs, active=active):
        table(p, x, y, w, h, ["Date", "Student", "Contact", "Reason / outcome", "Follow-up"], [.8, 1.3, 1.2, 2.8, .8], None, 34, checks=(4,))


def pg_seating(p, dest, active, crumbs, title):
    x, y, w, h = p.content
    with p.page(dest, title=title, crumbs=crumbs, active=active):
        field_row(p, x, y + h - 6, w, ["Class", "Period"])
        h -= 28
        p.rrect(x + w * 0.3, y + h - 40, w * 0.4, 34, 10, fill=p.t.tabs[4])
        p.text(x + w / 2, y + h - 27, "FRONT OF ROOM", "SansB", 10, p.t.tab_ink, align="center")
        cw_, rh = (w - 5 * 14) / 6, (h - 70 - 4 * 18) / 5
        for r in range(5):
            for c in range(6):
                p.rrect(x + c * (cw_ + 14), y + r * (rh + 18), cw_, rh, 10, stroke=p.t.muted, sw=1)


# ---------------------------------------------------------------- holidays & events
def pg_gift_list(p, dest, active, crumbs, title):
    x, y, w, h = p.content
    with p.page(dest, title=title, crumbs=crumbs, active=active):
        table(p, x, y, w, h, ["For", "Gift idea", "Budget", "Spent", "Bought", "Wrapped"], [1.3, 2.4, .8, .8, .7, .7], None, 32,
              checks=(4, 5))


def pg_card_list(p, dest, active, crumbs, title):
    x, y, w, h = p.content
    with p.page(dest, title=title, crumbs=crumbs, active=active):
        table(p, x, y, w, h, ["Name", "Address / email", "Sent", "Received"], [1.6, 3.2, .7, .8], None, 32, checks=(2, 3))


def pg_holiday_budget(p, dest, active, crumbs, title):
    x, y, w, h = p.content
    with p.page(dest, title=title, crumbs=crumbs, active=active):
        field_row(p, x, y + h - 6, w, ["Total budget", "Spent", "Left"])
        table(p, x, y, w, h - 28, ["Category", "Budget", "Actual", "Notes"], [1.6, 1, 1, 2.2], None, 32)


def pg_menu(p, dest, active, crumbs, title):
    x, y, w, h = p.content
    with p.page(dest, title=title, crumbs=crumbs, active=active):
        field_row(p, x, y + h - 6, w, ["Occasion", "Date", "Guests"])
        h -= 28
        half = (w - 16) / 2
        cols(p, x, y, w, h, [(1, lambda a, b, c, d: stack(p, a, b, c, d, [(1, B(p, "Starters", "lines", 26)), (1, B(p, "Mains", "lines", 26)),
                                                                          (1, B(p, "Sides", "lines", 26)), (1, B(p, "Desserts & drinks", "lines", 26))])),
                             (1, lambda a, b, c, d: stack(p, a, b, c, d, [(1.4, B(p, "Shopping list", "check", 24)),
                                                                          (1, B(p, "Prep timeline", "lines", 26))]))])
        del half


def pg_countdown(p, dest, active, crumbs, title, n=25):
    x, y, w, h = p.content
    with p.page(dest, title=title, crumbs=crumbs, active=active):
        per = 5
        rows = math.ceil(n / per)
        s = min((w - (per - 1) * 14) / per, (h - (rows - 1) * 14) / rows)
        gx = x + (w - (per * s + (per - 1) * 14)) / 2
        for k in range(n):
            r, c = divmod(k, per)
            bx, by = gx + c * (s + 14), y + h - (r + 1) * s - r * 14
            p.rrect(bx, by, s, s, 18, fill=p.t.tabs[k % 12])
            p.text(bx + s / 2, by + s / 2 - 16, str(k + 1), "Disp", 40, p.t.tab_ink, align="center")
            p.hline(bx + 16, bx + s - 16, by + 20, p.t.tab_ink, 0.6)


def pg_event(p, dest, active, crumbs, title):
    x, y, w, h = p.content
    with p.page(dest, title=title, crumbs=crumbs, active=active):
        field_row(p, x, y + h - 6, w, ["Event", "Date", "Time"])
        field_row(p, x, y + h - 34, w, ["Location", "Budget"])
        h -= 56
        cols(p, x, y, w, h, [(1, lambda a, b, c, d: stack(p, a, b, c, d, [(1.2, B(p, "Guest list", "check", 24)),
                                                                          (1, B(p, "Decor & theme", "lines", 26))])),
                             (1, lambda a, b, c, d: stack(p, a, b, c, d, [(1.2, B(p, "To do", "check", 24)),
                                                                          (1, B(p, "Day-of timeline", "lines", 26))]))])


def pg_memories(p, dest, active, crumbs, title):
    x, y, w, h = p.content
    with p.page(dest, title=title, crumbs=crumbs, active=active):
        bw = (w - 16) / 2
        for i in range(4):
            r, c = divmod(i, 2)
            p.rrect(x + c * (bw + 16), y + h - (r + 1) * 220 - r * 16, bw, 220, 14, stroke=p.t.line, sw=1)
            p.text(x + c * (bw + 16) + bw / 2, y + h - (r + 1) * 220 - r * 16 + 105, "photo", "Sans", 10, p.t.muted, align="center")
        p.box(x, y, w, h - 2 * 220 - 48, "Favorite moments & traditions", "lines", 28)


# ---------------------------------------------------------------- life dashboard
def pg_life_wheel(p, dest, active, crumbs, title):
    x, y, w, h = p.content
    areas = ["Health", "Career", "Money", "Family", "Friends", "Fun", "Growth", "Home"]
    with p.page(dest, title=title, crumbs=crumbs, active=active):
        p.text(x, y + h - 6, "Rate each area 1–10 by shading rings from the center out. Re-do it every quarter.", "Sans", 11, p.t.muted)
        cx, cy = x + w / 2, y + h * 0.55
        R = min(w, h) * 0.36
        for k in range(10, 0, -1):
            p.stroke(p.t.line, 0.8)
            p.c.circle(cx, cy, R * k / 10, stroke=1, fill=0)
        for i, a in enumerate(areas):
            ang = math.pi / 2 - i * 2 * math.pi / 8
            p.stroke(p.t.muted, 1)
            p.c.line(cx, cy, cx + R * math.cos(ang), cy + R * math.sin(ang))
            mid = ang - math.pi / 8
            p.text(cx + (R + 34) * math.cos(mid), cy + (R + 34) * math.sin(mid) - 4, a, "SansB", 12,
                   p.t.ink, align="center")
        p.box(x, y, w, h * 0.16, "One small action for my lowest area", "lines", 26)


def pg_vision(p, dest, active, crumbs, title):
    x, y, w, h = p.content
    with p.page(dest, title=title, crumbs=crumbs, active=active):
        tiles = [(0, 0, 2, 2), (2, 0, 1, 1), (2, 1, 1, 1), (0, 2, 1, 1), (1, 2, 2, 1), (0, 3, 1, 1), (1, 3, 1, 1), (2, 3, 1, 1)]
        cw_, rh = (w - 32) / 3, (h - 48) / 4
        for i, (c, r, sw, sh) in enumerate(tiles):
            bx, by = x + c * (cw_ + 16), y + h - (r + sh) * rh - (r + sh - 1) * 16
            p.rrect(bx, by, sw * cw_ + (sw - 1) * 16, sh * rh + (sh - 1) * 16, 16, fill=p.t.tabs[i % 12])
            p.text(bx + 16, by + 16, "paste an image or write a dream", "Sans", 9, p.t.tab_ink)


def pg_quarter_goals(p, dest, active, crumbs, title):
    x, y, w, h = p.content
    with p.page(dest, title=title, crumbs=crumbs, active=active):
        bw, bh = (w - 16) / 2, (h - 16) / 2
        for i, q in enumerate(["Q1 · Jan–Mar", "Q2 · Apr–Jun", "Q3 · Jul–Sep", "Q4 · Oct–Dec"]):
            r, c = divmod(i, 2)
            p.box(x + c * (bw + 16), y + h - (r + 1) * bh - r * 16, bw, bh, q, "check", 28)


def pg_finance_snapshot(p, dest, active, crumbs, title):
    x, y, w, h = p.content
    with p.page(dest, title=title, crumbs=crumbs, active=active):
        months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October",
                  "November", "December"]
        p.rrect(x, y, w, h, 14, fill=p.t.soft)
        hd, fr = ["Month", "Income", "Spent", "Saved", "Debt paid", "Net worth"], [1.4, 1, 1, 1, 1, 1.1]
        tot = sum(fr)
        xs = [x + 12]
        for f in fr:
            xs.append(xs[-1] + (w - 24) * f / tot)
        top = y + h - 14
        for i, t_ in enumerate(hd):
            p.text(xs[i] + 4, top - 12, t_.upper(), "SansB", 8.5, p.t.accent)
        top -= 22
        rh = (top - y - 10) / 13
        for r, m in enumerate(months + ["Year total"]):
            ry = top - (r + 1) * rh
            p.hline(x + 12, x + w - 12, ry, p.t.line, 0.7)
            p.text(xs[0] + 4, ry + rh / 2 - 4, m, "SansB" if r == 12 else "Sans", 10.5)


def pg_brain_dump(p, dest, active, crumbs, title):
    x, y, w, h = p.content
    with p.page(dest, title=title, crumbs=crumbs, active=active):
        p.dots(x, y + 200, w, h - 200, gap=22, r=1)
        cols(p, x, y, w, 184, [(1, B(p, "Do now", "check", 26)), (1, B(p, "Schedule", "check", 26)), (1, B(p, "Let go", "check", 26))])


# ---------------------------------------------------------------- section planner
def section_planner(path, theme, title, sections, size=PORTRAIT, cover_sub="", edition=None, meta=None, howto=None,
                    cover_year=None):
    """sections: [{"tab","id","name","pages":[(label, fn, kwargs)], "index": bool}]"""
    p = Planner(path, theme, size, tabs=[(s["tab"], s["id"]) for s in sections], title=title,
                subject=(meta or {}).get("subject", ""), keywords=(meta or {}).get("keywords", ""))
    p.cover(title, cover_sub, cover_year, edition=edition)
    p.how_to(sections=howto)
    for s in sections:
        pages = s["pages"]
        dests = [f"{s['id']}_{i}" for i in range(len(pages))]
        if s.get("index", True):
            section_index(p, s, pages, dests)
        else:
            dests[0] = s["id"]
        for i, (label, fn, kw) in enumerate(pages):
            kw = dict(kw)
            if kw.pop("_nav", False):
                kw["prev"] = dests[i - 1] if i > 0 else None
                kw["nxt"] = dests[i + 1] if i < len(pages) - 1 else None
            fn(p, dests[i], s["id"], [(s["name"], s["id"]), (label, None)], label, **kw)
    return p.save()


def section_index(p, s, pages, dests):
    x, y, w, h = p.content
    with p.page(s["id"], title=s["name"], kicker=s.get("kicker", "Section"), active=s["id"]):
        n = len(pages)
        if n <= 12:
            rh = min(62, (h - 10) / n - 10)
            yy = y + h - 10
            for i, (label, _, _) in enumerate(pages):
                p.rrect(x, yy - rh, w, rh, 14, fill=p.t.soft)
                p.rrect(x + 14, yy - rh + (rh - 30) / 2, 30, 30, 15, fill=p.t.tabs[i % 12])
                p.text(x + 29, yy - rh / 2 - 4, str(i + 1), "SansB", 11, p.t.tab_ink, align="center")
                p.text(x + 58, yy - rh / 2 - 5, label, "SansB", 14)
                p.text(x + w - 18, yy - rh / 2 - 5, "›", "SansB", 16, p.t.muted, align="right")
                p.link(x, yy - rh, w, rh, dests[i])
                yy -= rh + 10
        else:
            per = 7
            rows = math.ceil(n / per)
            s_ = min((w - (per - 1) * 10) / per, (h - (rows - 1) * 10) / rows)
            for i in range(n):
                r, c = divmod(i, per)
                bx, by = x + c * (s_ + 10), y + h - (r + 1) * s_ - r * 10
                p.rrect(bx, by, s_, min(s_, 64), 12, fill=p.t.soft)
                lab = pages[i][0].replace("Day ", "").replace("Week ", "")
                size = p.fit(lab, "SansB", 14, s_ - 10)
                p.text(bx + s_ / 2, by + min(s_, 64) / 2 - 5, lab, "SansB", size, align="center")
                p.link(bx, by, s_, min(s_, 64), dests[i])


def undated_month_page(p, dest, active, crumbs, title, day_prefix=None):
    """Blank month grid with write-in dates. With day_prefix, cell k links to f"{day_prefix}_{k}"."""
    x, y, w, h = p.content
    with p.page(dest, title=title, crumbs=crumbs, active=active):
        field_row(p, x, y + h - 6, w, ["Month", "Year"])
        top = y + h - 30
        cw, gh = w / 7, h * 0.64
        for i, d in enumerate(["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"]):
            p.text(x + cw * i + 8, top - 14, d, "SansB", 9, p.t.muted)
        top -= 22
        rh = (gh - 22) / 5
        for r in range(5):
            for i in range(7):
                n = r * 7 + i
                cx, ry = x + cw * i, top - (r + 1) * rh
                p.rrect(cx + 2, ry + 2, cw - 4, rh - 4, 8, fill=p.t.soft)
                p.rrect(cx + 8, ry + rh - 28, 22, 20, 5, stroke=p.t.line, sw=0.8)
                if day_prefix and n < 31:
                    p.text(cx + cw - 10, ry + 10, f"Day {n + 1}", "Sans", 7, p.t.muted, align="right")
                    p.link(cx + 2, ry + 2, cw - 4, rh - 4, f"{day_prefix}_{n + 1}")
        bh = h - gh - 46
        cols(p, x, y, w, bh, [(1, B(p, "Monthly goals", "check", 24)), (1, B(p, "Notes", "lines", 24))])
