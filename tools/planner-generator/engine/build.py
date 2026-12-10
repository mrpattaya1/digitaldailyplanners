"""Builds all 24 Digital Daily Planners products into ../out/<slug>/."""
from __future__ import annotations

import json
import os
import shutil
import sys
import time

sys.path.insert(0, os.path.dirname(__file__))
from ddp import A5, LANDSCAPE, LETTER, MON3, MONTHS, PORTRAIT, THEMES, Planner  # noqa: E402
from dated import Span, dated_planner  # noqa: E402
import prompts as PR  # noqa: E402
import sections as S  # noqa: E402
import stickers as K  # noqa: E402

OUT = os.path.join(os.path.dirname(__file__), "..", "out")
STATS: dict = {}


def odir(slug):
    d = os.path.join(OUT, slug)
    os.makedirs(d, exist_ok=True)
    return d


def pdf(slug, name):
    return os.path.join(odir(slug), name)


def rec(slug, **kw):
    STATS.setdefault(slug, {}).update(kw)


ALL_APPS = ["GoodNotes", "Notability", "Noteshelf", "Samsung Notes", "Xodo", "Zinnia"]


def n_pages(label, fn, n, **kw):
    return [(f"{label} {i + 1}", fn, dict(kw)) for i in range(n)]


def notes_sec(tab="NOTES", sid="notes", per=4, kinds=("lined", "dotted", "grid")):
    pages = []
    for k in kinds:
        pages += [(f"{k.capitalize()} {i + 1}", S.pg_notes, {"kind": k}) for i in range(per)]
    return {"tab": tab, "id": sid, "name": "Notes", "pages": pages, "kicker": "Notes"}


# ======================================================================== dated planners
def p01():
    slug = "2027-digital-planner-minimal-neutral"
    files = []
    for ws in ("monday", "sunday"):
        f = pdf(slug, f"2027 Digital Planner - Minimal Neutral ({ws.capitalize()} start).pdf")
        n = dated_planner(f, THEMES["minimal"], Span(2027, 1, 12, ws), "2027 Digital Planner", cover_year=2027,
                          meta={"subject": "Hyperlinked 2027 digital planner"})
        files.append(f)
    rec(slug, files=files, pages=n)


def p03():
    slug = "2027-weekly-dashboard-planner-vertical"
    files = []
    for ws in ("monday", "sunday"):
        f = pdf(slug, f"2027 Weekly Dashboard Planner ({ws.capitalize()} start).pdf")
        n = dated_planner(f, THEMES["ocean"], Span(2027, 1, 12, ws), "2027 Weekly Dashboard Planner", cover_year=2027,
                          weekly_style="vertical", dailies=False)
        files.append(f)
    rec(slug, files=files, pages=n)


def _budget_section():
    return [("BUDGET", "budget", lambda p, d, a: _budget_pages(p, d))]


def _budget_pages(p, dest):
    x, y, w, h = p.content
    with p.page(dest, title="Budget & bills", kicker="Money", active=dest):
        p.para(x, y + h - 20, "Your monthly budget pages and bill tracker. Tap a page below.", w, 13, 18)
        items = [("Bill tracker", f"{dest}_bills")] + [(MONTHS[i], f"{dest}_{i}") for i in range(12)]
        yy = y + h - 60
        for i, (lab, d) in enumerate(items):
            r, c = divmod(i, 2)
            bw = (w - 16) / 2
            bx, by = x + c * (bw + 16), yy - (r + 1) * 56 - r * 10
            p.rrect(bx, by, bw, 56, 14, fill=p.t.soft)
            p.text(bx + 18, by + 22, lab, "SansB", 14)
            p.link(bx, by, bw, 56, d)
    S.pg_bill_tracker(p, f"{dest}_bills", dest, [("Budget", dest), ("Bill tracker", None)], "Bill tracker")
    for i in range(12):
        S.pg_budget_month(p, f"{dest}_{i}", dest, [("Budget", dest), (MONTHS[i], None)], f"{MONTHS[i]} budget")


def p11():
    slug = "2027-rainbow-all-in-one-planner-stickers"
    f = pdf(slug, "2027 Rainbow All-in-One Planner.pdf")
    n = dated_planner(f, THEMES["rainbow"], Span(2027, 1, 12, "monday"), "2027 Rainbow Planner", cover_year=2027,
                      edition="All-in-one edition", sections=_budget_section(),
                      cover_sub="Monday start · daily, weekly, monthly + budget")
    f2 = pdf(slug, "2027 Rainbow All-in-One Planner (Sunday start).pdf")
    dated_planner(f2, THEMES["rainbow"], Span(2027, 1, 12, "sunday"), "2027 Rainbow Planner", cover_year=2027,
                  edition="All-in-one edition", sections=_budget_section(),
                  cover_sub="Sunday start · daily, weekly, monthly + budget")
    z = pdf(slug, "Rainbow Sticker Pack.zip")
    count, sp, _ = K.package("Rainbow Sticker Pack", K.functional_set("rainbow"), "/tmp/build_rainbow", z,
                             "Rainbow Sticker Pack", README_STICKERS)
    rec(slug, files=[f, f2, z], pages=n, stickers=count, sticker_pages=sp)


def p12():
    slug = "2027-landscape-digital-planner-pastel"
    files = []
    for ws in ("monday", "sunday"):
        f = pdf(slug, f"2027 Landscape Planner - Pastel ({ws.capitalize()} start).pdf")
        n = dated_planner(f, THEMES["pastel"], Span(2027, 1, 12, ws), "2027 Landscape Planner", size=LANDSCAPE,
                          cover_year=2027)
        files.append(f)
    rec(slug, files=files, pages=n)


def p17():
    slug = "2027-elegant-planner-gold-ivory"
    files = []
    for ws in ("monday", "sunday"):
        f = pdf(slug, f"2027 Elegant Planner - Gold and Ivory ({ws.capitalize()} start).pdf")
        n = dated_planner(f, THEMES["gold"], Span(2027, 1, 12, ws), "2027 Elegant Planner", cover_year=2027,
                          edition="Gold & Ivory edition")
        files.append(f)
    rec(slug, files=files, pages=n)


def _student_sections():
    def build(p, dest, active):
        x, y, w, h = p.content
        subs = [("Class timetable (semester 1)", S.pg_timetable), ("Class timetable (semester 2)", S.pg_timetable)] + \
               [(f"Assignment tracker {i + 1}", S.pg_assignments) for i in range(6)] + \
               [("Exam countdown", S.pg_exam_countdown)] + [(f"Grade tracker {i + 1}", S.pg_grades) for i in range(3)]
        with p.page(dest, title="School", kicker="Classes & grades", active=dest):
            yy = y + h - 10
            for i, (lab, _) in enumerate(subs):
                p.rrect(x, yy - 50, w, 44, 12, fill=p.t.soft)
                p.text(x + 18, yy - 33, lab, "SansB", 13)
                p.link(x, yy - 50, w, 44, f"{dest}_{i}")
                yy -= 52
        for i, (lab, fn) in enumerate(subs):
            fn(p, f"{dest}_{i}", dest, [("School", dest), (lab, None)], lab)
    return [("SCHOOL", "school", build)]


def p19():
    slug = "2026-2027-academic-student-planner"
    files = []
    for ws in ("monday", "sunday"):
        f = pdf(slug, f"2026-2027 Academic Student Planner ({ws.capitalize()} start).pdf")
        n = dated_planner(f, THEMES["ocean"], Span(2026, 8, 12, ws), "Academic Student Planner",
                          weekly_style="vertical", dailies=False, sections=_student_sections(),
                          edition="August 2026 – July 2027", cover_sub="Weekly + monthly · classes, assignments, exams")
        files.append(f)
    rec(slug, files=files, pages=n)


def _teacher_sections():
    def build(p, dest, active):
        x, y, w, h = p.content
        subs = [(f"Gradebook {i + 1}", S.pg_grades, {"people": True}) for i in range(6)] + \
               [(f"Seating chart {i + 1}", S.pg_seating, {}) for i in range(4)] + \
               [(f"Parent contact log {i + 1}", S.pg_contact_log, {}) for i in range(3)] + \
               [("Class timetable", S.pg_timetable, {})]
        with p.page(dest, title="Classroom", kicker="Records", active=dest):
            yy = y + h - 10
            for i, (lab, _, _) in enumerate(subs):
                p.rrect(x, yy - 50, w, 44, 12, fill=p.t.soft)
                p.text(x + 18, yy - 33, lab, "SansB", 13)
                p.link(x, yy - 50, w, 44, f"{dest}_{i}")
                yy -= 52
        for i, (lab, fn, kw) in enumerate(subs):
            fn(p, f"{dest}_{i}", dest, [("Classroom", dest), (lab, None)], lab, **kw)
    return [("CLASS", "classroom", build)]


def p22():
    slug = "2026-2027-teacher-lesson-planner"
    f = pdf(slug, "2026-2027 Teacher Lesson Planner.pdf")
    n = dated_planner(f, THEMES["sunny"], Span(2026, 8, 12, "monday"), "Teacher Lesson Planner",
                      weekly_style="lesson", dailies=False, sections=_teacher_sections(),
                      edition="August 2026 – July 2027", cover_sub="Weekly lesson plans · gradebook · seating charts")
    rec(slug, files=[f], pages=n)


# ======================================================================== undated & section planners
def p02():
    slug = "undated-daily-planner-time-blocking"
    f = pdf(slug, "Undated Daily Planner - Time Blocking.pdf")
    secs = []
    for m in range(12):
        sid = f"mo{m + 1}"
        pages = [("Month overview", S.undated_month_page, {"day_prefix": sid})]
        pages += [(f"Day {k + 1}", S.pg_undated_day, {"_nav": True}) for k in range(31)]
        secs.append({"tab": f"M{m + 1}", "id": sid, "name": f"Month {m + 1}", "pages": pages, "kicker": "Undated month"})
    secs.append(notes_sec())
    n = S.section_planner(f, THEMES["neutral"], "Undated Daily Planner", secs, cover_sub="Time blocking · start any day, any year")
    rec(slug, files=[f], pages=n)


def p04():
    slug = "botanical-wellness-journal-habit-tracker"
    f = pdf(slug, "Botanical Wellness Journal and Habit Tracker.pdf")
    secs = [
        {"tab": "HABITS", "id": "habits", "name": "Habit trackers", "pages": n_pages("Month", S.pg_habit_month, 12)},
        {"tab": "WELL", "id": "well", "name": "Wellness trackers", "pages": n_pages("Month", S.pg_wellness_month, 12)},
        {"tab": "MOOD", "id": "mood", "name": "Year in pixels", "pages": [("Mood", S.pg_year_pixels, {}),
                                                                          ("Energy", S.pg_year_pixels, {"legend": ("Buzzing", "Good", "Steady", "Tired", "Drained")})]},
        {"tab": "CARE", "id": "care", "name": "Self-care", "pages": [("Self-care menu", S.pg_self_care, {})] +
                                                                    n_pages("Brain dump", S.pg_brain_dump, 6)},
        {"tab": "MOVE", "id": "move", "name": "Workouts", "pages": n_pages("Workout", S.pg_workout, 24)},
        {"tab": "FOOD", "id": "food", "name": "Meals", "pages": n_pages("Week", S.pg_meal_week, 12) + n_pages("Recipe", S.pg_recipe, 6)},
        {"tab": "JOURNAL", "id": "journal", "name": "Journal", "pages": n_pages("Page", S.pg_notes, 24, kind="dotted")},
    ]
    n = S.section_planner(f, THEMES["botanical"], "Wellness Journal", secs, edition="Botanical", cover_sub="Habits · mood · sleep · water · movement · meals")
    rec(slug, files=[f], pages=n)


def p05():
    slug = "guided-gratitude-journal-365-prompts"
    f = pdf(slug, "Guided Gratitude Journal - 365 Prompts.pdf")
    secs = []
    day = 0
    for mi, (mname, theme, ps) in enumerate(PR.THEMES):
        pages = []
        for prompt in ps:
            day += 1
            pages.append((f"Day {day}", S.pg_prompt, {"prompt": prompt, "_nav": True}))
        secs.append({"tab": MON3[mi], "id": f"g{mi}", "name": f"{mname}: {theme}", "pages": pages, "kicker": f"Month {mi + 1}"})
    n = S.section_planner(f, THEMES["pastel"], "Gratitude Journal", secs, edition="Guided · 365 prompts",
                          cover_sub="One prompt a day · start any time")
    rec(slug, files=[f], pages=n, prompts=day)


def p06():
    slug = "meal-planner-grocery-list-notebook"
    f = pdf(slug, "Meal Planner and Grocery List Notebook.pdf")
    secs = [
        {"tab": "MEALS", "id": "meals", "name": "Weekly meal plans", "pages": n_pages("Week", S.pg_meal_week, 52)},
        {"tab": "SHOP", "id": "shop", "name": "Grocery lists", "pages": n_pages("List", S.pg_grocery, 26)},
        {"tab": "RECIPES", "id": "recipes", "name": "Recipes", "pages": n_pages("Recipe", S.pg_recipe, 40)},
        {"tab": "EVENTS", "id": "events", "name": "Dinner parties", "pages": n_pages("Menu", S.pg_menu, 6)},
        notes_sec(per=3),
    ]
    n = S.section_planner(f, THEMES["sunny"], "Meal Planner", secs, edition="& grocery lists", cover_sub="52 weekly plans · grocery lists · recipe cards")
    rec(slug, files=[f], pages=n)


def p07():
    slug = "2027-budget-planner-paycheck-bills"
    f = pdf(slug, "2027 Budget Planner - Paycheck and Bills.pdf")
    secs = [{"tab": "2027", "id": "overview", "name": "2027 overview",
             "pages": [("Finance snapshot", S.pg_finance_snapshot, {}), ("Bill tracker", S.pg_bill_tracker, {}),
                       ("Net worth (Q1)", S.pg_net_worth, {}), ("Net worth (Q2)", S.pg_net_worth, {}),
                       ("Net worth (Q3)", S.pg_net_worth, {}), ("Net worth (Q4)", S.pg_net_worth, {})]}]
    for m in range(12):
        secs.append({"tab": MON3[m], "id": f"b{m}", "name": f"{MONTHS[m]} 2027",
                     "pages": [("Monthly budget", S.pg_budget_month, {}), ("Paycheck plan", S.pg_paycheck, {}),
                               ("Expense log", S.pg_expense_log, {}), ("Expense log (cont.)", S.pg_expense_log, {})]})
    secs.append({"tab": "SAVE", "id": "save", "name": "Savings", "pages": [("Sinking funds", S.pg_sinking_funds, {})] +
                 n_pages("Savings goal", S.pg_savings_goal, 4)})
    secs.append({"tab": "DEBT", "id": "debt", "name": "Debt payoff", "pages": [("My debts & method", S.pg_debt_overview, {})] +
                 n_pages("Debt tracker", S.pg_debt_tracker, 4)})
    n = S.section_planner(f, THEMES["botanical"], "Budget Planner", secs, cover_year=2027,
                          cover_sub="Paychecks · bills · savings · debt")
    rec(slug, files=[f], pages=n)


def p08():
    slug = "savings-challenge-pack-12"
    f = pdf(slug, "Savings Challenge Pack - Digital.pdf")
    pages = [(name, S.pg_challenge, {"amounts": amts, "per_row": per, "note": note}) for (name, amts, per, note) in S.CHALLENGES]
    secs = [{"tab": "ALL", "id": "all", "name": "12 savings challenges", "pages": pages}]
    n = S.section_planner(f, THEMES["rainbow"], "Savings Challenges", secs, edition="12 challenges", cover_sub="Color a box every time you save")
    fp = pdf(slug, "Savings Challenge Pack - Printable (US Letter).pdf")
    p = Planner(fp, THEMES["rainbow"], LETTER, title="Savings Challenge Pack - Printable", virtual_w=700)
    for i, (name, amts, per, note) in enumerate(S.CHALLENGES):
        S.pg_challenge(p, f"c{i}", None, None, name, amounts=amts, per_row=per, note=note)
    p.save()
    rec(slug, files=[f, fp], pages=n, printable_pages=12)


def p09():
    slug = "debt-payoff-planner-snowball-avalanche"
    f = pdf(slug, "Debt Payoff Planner - Snowball and Avalanche.pdf")
    secs = [
        {"tab": "START", "id": "start", "name": "Start here", "pages": [("My debts & method", S.pg_debt_overview, {}),
                                                                        ("Net worth today", S.pg_net_worth, {})]},
        {"tab": "DEBTS", "id": "debts", "name": "Debt trackers", "pages": n_pages("Debt", S.pg_debt_tracker, 10)},
        {"tab": "BUDGET", "id": "budget", "name": "Monthly budgets", "pages": n_pages("Month", S.pg_budget_month, 12)},
        {"tab": "BILLS", "id": "bills", "name": "Bills", "pages": [("Bill tracker", S.pg_bill_tracker, {})] + n_pages("Paycheck plan", S.pg_paycheck, 6)},
        {"tab": "SPEND", "id": "spend", "name": "Spending logs", "pages": n_pages("Log", S.pg_expense_log, 12)},
        {"tab": "WINS", "id": "wins", "name": "Milestones & wins", "pages": [("Debt-free countdown", S.pg_challenge,
                                                                                {"amounts": [0.0] * 36, "per_row": 6, "note": "One box per month until debt-free."})] +
         n_pages("Wins journal", S.pg_notes, 6, kind="lined")},
    ]
    n = S.section_planner(f, THEMES["berry"], "Debt Payoff Planner", secs, edition="Snowball & avalanche", cover_sub="Track every balance down to zero")
    rec(slug, files=[f], pages=n)


def p10():
    slug = "life-dashboard-planner-goals-finance-habits"
    f = pdf(slug, "Life Dashboard Planner.pdf")
    secs = [
        {"tab": "VISION", "id": "vision", "name": "Vision", "pages": [("Vision board", S.pg_vision, {}), ("Quarterly goals", S.pg_quarter_goals, {})] +
         [(f"Wheel of life (Q{i + 1})", S.pg_life_wheel, {}) for i in range(4)]},
        {"tab": "MONEY", "id": "money", "name": "Money", "pages": [("Year snapshot", S.pg_finance_snapshot, {})] +
         n_pages("Budget", S.pg_budget_month, 12) + [("Sinking funds", S.pg_sinking_funds, {})]},
        {"tab": "HABITS", "id": "habits", "name": "Habits", "pages": n_pages("Month", S.pg_habit_month, 12) + [("Year in pixels", S.pg_year_pixels, {})]},
        {"tab": "WEEKS", "id": "weeks", "name": "Weekly planning", "pages": [(f"Week {i + 1}", S.pg_undated_week, {"_nav": True}) for i in range(52)]},
        {"tab": "DUMP", "id": "dump", "name": "Brain dumps", "pages": n_pages("Brain dump", S.pg_brain_dump, 12)},
        {"tab": "READ", "id": "read", "name": "Reading", "pages": [("Reading log", S.pg_reading_log, {}), ("Bookshelf", S.pg_bookshelf, {})]},
        notes_sec(per=4),
    ]
    n = S.section_planner(f, THEMES["dark"], "Life Dashboard", secs, edition="Planner", cover_sub="Goals · money · habits · weekly planning")
    rec(slug, files=[f], pages=n)


def p13():
    slug = "printable-planner-inserts-a5-letter"
    files = []
    for size, label in ((LETTER, "US Letter"), (A5, "A5")):
        f = pdf(slug, f"Printable Planner Inserts - {label}.pdf")
        p = Planner(f, THEMES["minimal"], size, title=f"Printable Planner Inserts - {label}", virtual_w=640 if label == "A5" else 700)
        p.cover("Planner Inserts", f"Printable · {label}")
        pages = [("Month", S.undated_month_page), ("Week", S.pg_undated_week),
                 ("Day", S.pg_undated_day), ("Habit tracker", S.pg_habit_month), ("Budget", S.pg_budget_month),
                 ("Bill tracker", S.pg_bill_tracker), ("Expense log", S.pg_expense_log), ("Meal plan", S.pg_meal_week),
                 ("Grocery list", S.pg_grocery), ("Workout log", S.pg_workout), ("Reading log", S.pg_reading_log),
                 ("Goals", S.pg_quarter_goals), ("Brain dump", S.pg_brain_dump), ("Lined", None), ("Dotted", None), ("Grid", None)]
        for i, (lab, fn) in enumerate(pages):
            if fn is None:
                S.pg_notes(p, f"i{i}", None, None, lab, kind=lab.lower())
            else:
                fn(p, f"i{i}", None, None, lab)
        n = p.save()
        files.append(f)
    rec(slug, files=files, pages=n, templates=len(pages))


def p16():
    slug = "linen-dotted-journal-12-sections"
    f = pdf(slug, "Linen Dotted Journal - 12 Sections.pdf")
    names = ["Ideas", "Goals", "Travel", "Recipes", "Reading", "Health", "Money", "Work", "Projects", "Lists", "Memories", "Doodles"]
    secs = [{"tab": nm.upper()[:8], "id": f"s{i}", "name": nm, "pages": n_pages("Page", S.pg_notes, 20, kind="dotted")}
            for i, nm in enumerate(names)]
    n = S.section_planner(f, THEMES["neutral"], "Dotted Journal", secs, edition="Linen", cover_sub="12 tabbed sections · 240 dotted pages")
    rec(slug, files=[f], pages=n, dotted_pages=240)


def p18():
    slug = "subject-notebook-10-tabs-cornell-grid"
    f = pdf(slug, "Subject Notebook - 10 Tabs.pdf")
    secs = []
    for i in range(10):
        pages = n_pages("Cornell", S.pg_notes, 10, kind="cornell") + n_pages("Lined", S.pg_notes, 10, kind="lined") + \
            n_pages("Grid", S.pg_notes, 10, kind="grid")
        secs.append({"tab": f"SUBJ {i + 1}", "id": f"sub{i}", "name": f"Subject {i + 1}", "pages": pages})
    n = S.section_planner(f, THEMES["berry"], "Subject Notebook", secs, edition="10 subjects", cover_sub="Cornell · lined · grid paper")
    rec(slug, files=[f], pages=n)


def p20():
    slug = "exam-study-planner-revision-tracker"
    f = pdf(slug, "Exam Study Planner and Revision Tracker.pdf")
    secs = [
        {"tab": "EXAMS", "id": "exams", "name": "Exams", "pages": n_pages("Countdown", S.pg_exam_countdown, 2) + [("Timetable", S.pg_timetable, {})]},
        {"tab": "REVISE", "id": "revise", "name": "Revision trackers", "pages": n_pages("Subject", S.pg_revision, 10)},
        {"tab": "STUDY", "id": "study", "name": "Study sessions", "pages": n_pages("Session", S.pg_study_session, 40)},
        {"tab": "NOTES", "id": "notes", "name": "Cornell notes", "pages": n_pages("Notes", S.pg_notes, 20, kind="cornell")},
        {"tab": "GRADES", "id": "grades", "name": "Results", "pages": n_pages("Grade tracker", S.pg_grades, 2)},
    ]
    n = S.section_planner(f, THEMES["pastel"], "Exam Study Planner", secs, edition="& revision tracker", cover_sub="Countdowns · revision · focus sessions")
    rec(slug, files=[f], pages=n)


def p21():
    slug = "free-weekly-planner-sampler"
    f = pdf(slug, "Free Weekly Planner Sampler.pdf")
    secs = [
        {"tab": "MONTH", "id": "month", "name": "Month", "pages": [("Month overview", S.undated_month_page, {})], "index": False},
        {"tab": "WEEKS", "id": "weeks", "name": "Weekly pages", "pages": [(f"Week {i + 1}", S.pg_undated_week, {"_nav": True}) for i in range(4)]},
        {"tab": "HABITS", "id": "habits", "name": "Habits", "pages": [("Habit tracker", S.pg_habit_month, {})], "index": False},
        notes_sec(per=1),
    ]
    n = S.section_planner(f, THEMES["neutral"], "Weekly Planner", secs, edition="Free sampler", cover_sub="Try a month of digital planning")
    rec(slug, files=[f], pages=n)


def p23():
    slug = "reading-journal-book-tracker"
    f = pdf(slug, "Reading Journal and Book Tracker.pdf")
    secs = [
        {"tab": "LOG", "id": "log", "name": "Reading log", "pages": n_pages("Log", S.pg_reading_log, 3) + [("Bookshelf", S.pg_bookshelf, {})]},
        {"tab": "REVIEWS", "id": "reviews", "name": "Book reviews", "pages": n_pages("Review", S.pg_book_review, 50)},
        {"tab": "TBR", "id": "tbr", "name": "To be read", "pages": n_pages("List", S.pg_notes, 4, kind="lined")},
        {"tab": "QUOTES", "id": "quotes", "name": "Favorite quotes", "pages": n_pages("Page", S.pg_notes, 10, kind="dotted")},
        {"tab": "GOALS", "id": "goals", "name": "Reading goals", "pages": [("Reading challenge", S.pg_challenge,
                                                                            {"amounts": [0.0] * 52, "per_row": 8, "note": "One box per book. Can you fill all 52?"})]},
    ]
    n = S.section_planner(f, THEMES["berry"], "Reading Journal", secs, edition="& book tracker", cover_sub="50 book reviews · reading log · bookshelf")
    rec(slug, files=[f], pages=n)


def p24():
    slug = "holiday-gift-planner"
    f = pdf(slug, "Holiday and Gift Planner.pdf")
    secs = [
        {"tab": "COUNT", "id": "count", "name": "Countdown", "pages": [("Countdown to the holidays", S.pg_countdown, {})], "index": False},
        {"tab": "GIFTS", "id": "gifts", "name": "Gift lists", "pages": n_pages("Gift list", S.pg_gift_list, 4)},
        {"tab": "BUDGET", "id": "budget", "name": "Holiday budget", "pages": n_pages("Budget", S.pg_holiday_budget, 2)},
        {"tab": "CARDS", "id": "cards", "name": "Card list", "pages": n_pages("Cards", S.pg_card_list, 2)},
        {"tab": "MENUS", "id": "menus", "name": "Menus", "pages": n_pages("Menu", S.pg_menu, 3)},
        {"tab": "EVENTS", "id": "events", "name": "Events", "pages": n_pages("Event", S.pg_event, 4)},
        {"tab": "MEMORY", "id": "memory", "name": "Memories", "pages": n_pages("Memories", S.pg_memories, 2)},
        notes_sec(per=2),
    ]
    n = S.section_planner(f, THEMES["berry"], "Holiday Planner", secs, edition="& gift organizer", cover_sub="Gifts · budget · cards · menus · events")
    rec(slug, files=[f], pages=n)


# ======================================================================== stickers
README_STICKERS = """Thank you for your purchase!

HOW TO USE
- PNG folder: every sticker is a separate transparent PNG. Drag them into GoodNotes, Notability,
  Samsung Notes and most planner apps, or add them to GoodNotes' Elements / Stickers.
- Sticker Book PDF: the same stickers laid out on pages. Import it, then use the lasso tool to copy
  and paste stickers into your planner.

LICENSE
Personal use. You may use these stickers in your own planners and journals, including ones you
share on social media. Please don't resell or redistribute the sticker files themselves.

Icons in the icon stickers are from Lucide (lucide.dev), used under the ISC license; see
LICENSE-lucide-icons.txt.

digitaldailyplanners.com
"""


def p14():
    slug = "functional-sticker-book-png"
    z = pdf(slug, "Functional Sticker Book.zip")
    count, pages, _ = K.package("Functional Sticker Book", K.functional_set("neutral"), "/tmp/build_func", z,
                                "Functional Sticker Book", README_STICKERS)
    rec(slug, files=[z], stickers=count, sticker_pages=pages)


def p15():
    slug = "washi-tape-aesthetic-sticker-collection"
    z = pdf(slug, "Washi Tape and Aesthetic Stickers.zip")
    count, pages, _ = K.package("Washi and Aesthetic Stickers", K.aesthetic_set("pastel"), "/tmp/build_washi", z,
                                "Washi and Aesthetic Stickers", README_STICKERS)
    rec(slug, files=[z], stickers=count, sticker_pages=pages)


BUILDERS = [p01, p02, p03, p04, p05, p06, p07, p08, p09, p10, p11, p12, p13, p14, p15, p16, p17, p18, p19, p20, p21, p22, p23, p24]

if __name__ == "__main__":
    only = set(sys.argv[1:])
    t0 = time.time()
    for b in BUILDERS:
        if only and b.__name__ not in only:
            continue
        t = time.time()
        b()
        print(f"{b.__name__} ok  {time.time() - t:.1f}s", flush=True)
    path = os.path.join(OUT, "stats.json")
    old = json.load(open(path)) if os.path.exists(path) else {}
    old.update({k: {**v, "files": [os.path.basename(f) for f in v["files"]],
                    "sizes": [os.path.getsize(f) for f in v["files"]]} for k, v in STATS.items()})
    json.dump(old, open(path, "w"), indent=1)
    print(f"done in {time.time() - t0:.0f}s")
    del shutil
