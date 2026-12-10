"""Listing data + original SEO/GEO write-ups for all 24 products.

Descriptions open with a direct answer ("what is it / who is it for"), then list
exactly what's inside (counts come from the real build stats), then specs,
compatibility, delivery and a short FAQ — the structure search engines and AI
assistants quote most reliably.
"""
from __future__ import annotations

import json
import os

OUT = os.path.join(os.path.dirname(__file__), "..", "out")
PDF_APPS = ["GoodNotes", "Notability", "Noteshelf", "Samsung Notes", "Xodo", "Zinnia"]
EINK = ["reMarkable", "Kindle Scribe", "Boox"]

# fmt: off
L = [
 dict(n=1, slug="2027-digital-planner-minimal-neutral", theme="minimal", price=1499, category="digital-planners",
  title="2027 Digital Planner — Minimal Neutral, Hyperlinked (GoodNotes & Notability)",
  year=2027, dated=True, week_start="both", orientation="portrait", hyperlinked=True, apps=PDF_APPS, formats=["pdf"],
  tags=["2027 digital planner", "goodnotes planner", "notability planner", "ipad planner", "hyperlinked planner",
        "minimal planner", "neutral planner", "daily planner 2027", "weekly planner", "monthly planner",
        "dated planner", "android planner", "digital planner pdf"],
  headline="2027 Digital Planner", sub="Minimal · hyperlinked · 457 pages",
  summary="A calm, minimal 2027 digital planner with every page linked together, so you can go from the year overview to any month, week or day in one tap. It's a dated, all-in-one planner for people who like structure without clutter: soft neutral tones, generous writing space and a time-blocked daily page for every day of 2027.",
  inside=["Year-at-a-glance overview with every date linked to its daily page", "2027 goals & vision page",
          "12 monthly calendars, each followed by a plan & habit tracker page",
          "53 weekly spreads with tappable day headers",
          "365 daily pages with an hourly schedule (6am–10pm), top 3 priorities, to-do list, notes, water and mood trackers",
          "Mini calendar on every daily page and previous/next day arrows", "10 notes pages (lined, dotted, grid, blank, Cornell)",
          "Two versions included: Monday start and Sunday start"],
  ideal="Anyone who wants one planner for the whole year: busy professionals, parents juggling schedules, and minimalists who prefer clean layouts.",
  faq=[("Is this planner dated or undated?", "It's dated for January–December 2027, and both Monday-start and Sunday-start versions are included."),
       ("Can I use it on an Android tablet?", "Yes. It's a standard hyperlinked PDF that works in Samsung Notes, Xodo, Noteshelf and other PDF annotation apps."),
       ("How many pages are there?", "457 pages per version, including 365 daily pages and 53 weekly spreads.")],
  picks=[3, 6, 9]),

 dict(n=2, slug="undated-daily-planner-time-blocking", theme="neutral", price=899, category="daily-planners",
  title="Undated Daily Planner with Time Blocking — Hyperlinked Digital Planner",
  year=None, dated=False, week_start="monday", orientation="portrait", hyperlinked=True, apps=PDF_APPS, formats=["pdf"],
  tags=["undated daily planner", "time blocking planner", "digital daily planner", "goodnotes daily planner", "undated planner",
        "ipad daily planner", "hourly planner", "productivity planner", "hyperlinked planner", "reusable planner",
        "notability planner", "to do list planner", "daily schedule"],
  headline="Undated Daily Planner", sub="Time blocking · start any day",
  summary="An undated digital daily planner built around time blocking: plan your day hour by hour, pick your three priorities and keep a running to-do list. Because nothing is pre-dated, you can start on any day of any year and never waste a page.",
  inside=["12 undated month sections, each with a month overview where every box links to its daily page",
          "372 time-blocked daily pages (31 per month) with Date and Weather fields",
          "Hourly schedule from 6am to 10pm with half-hour guide lines", "Top 3 priorities, to-do checklist, notes and a gratitude box on every page",
          "Previous/next day arrows on every daily page", "12 notes pages (lined, dotted, grid)"],
  ideal="Students, freelancers and anyone who plans day by day, or who has abandoned dated planners halfway through the year.",
  faq=[("What is time blocking?", "Time blocking means giving each task a specific slot in your day's schedule instead of keeping a loose list. The hourly column on each page is designed for exactly that."),
       ("Can I reuse it next year?", "Yes. Pages are undated, so you can keep going until you've used all 372 days, or duplicate pages inside your app.")],
  picks=[4, 5, 40]),

 dict(n=3, slug="2027-weekly-dashboard-planner-vertical", theme="ocean", price=999, category="weekly-planners",
  title="2027 Weekly Dashboard Planner — Vertical Layout, Hyperlinked",
  year=2027, dated=True, week_start="both", orientation="portrait", hyperlinked=True, apps=PDF_APPS, formats=["pdf"],
  tags=["2027 weekly planner", "vertical weekly planner", "weekly dashboard", "digital weekly planner", "goodnotes weekly",
        "hyperlinked planner", "2027 digital planner", "ipad weekly planner", "week at a glance", "dated planner",
        "monthly planner", "productivity planner", "notability planner"],
  headline="2027 Weekly Dashboard", sub="Vertical week · hyperlinked",
  summary="A 2027 weekly planner for people who think in weeks, not days. Each week shows seven vertical columns with checklists, plus a dashboard for your weekly focus, habits and notes, and everything links back to the monthly calendar and year overview.",
  inside=["Year-at-a-glance overview and 2027 goals page", "12 monthly calendars with focus, important dates and to-do boxes",
          "12 monthly plan & habit tracker pages", "53 vertical weekly spreads with seven checklist columns",
          "Weekly focus, habit and notes dashboard on every spread", "10 notes pages",
          "Monday-start and Sunday-start versions included"],
  ideal="Planners who want a lighter setup than daily pages: busy weeks, school runs, side projects and shift work.",
  faq=[("Does this planner have daily pages?", "No. It's a weekly planner by design, so each week is one page. If you want daily pages too, see the 2027 Digital Planner."),
       ("Which week start is included?", "Both. You get a Monday-start file and a Sunday-start file.")],
  picks=[5, 7, 30]),

 dict(n=4, slug="botanical-wellness-journal-habit-tracker", theme="botanical", price=1299, category="wellness-planners",
  title="Botanical Wellness Journal & Habit Tracker — Digital Self-Care Planner",
  year=None, dated=False, week_start=None, orientation="portrait", hyperlinked=True, apps=PDF_APPS, formats=["pdf"],
  tags=["wellness journal", "habit tracker", "self care planner", "digital wellness planner", "mood tracker",
        "year in pixels", "workout log", "meal planner", "botanical planner", "goodnotes journal",
        "health tracker", "sleep tracker", "digital journal"],
  headline="Wellness Journal", sub="Habits · mood · sleep · movement",
  summary="A botanical-themed digital wellness journal that brings your habits, mood, sleep, water, movement and meals together in one tabbed notebook. It's undated, so you can start this week and track at your own pace.",
  inside=["12 monthly habit trackers (12 habits × 31 days each)", "12 monthly wellness logs for sleep, water, steps, movement, mood and self-care",
          "2 'year in pixels' pages: one for mood, one for energy", "Self-care menu with 16 ideas to check off, plus 6 brain-dump pages",
          "24 workout logs (strength + cardio)", "12 weekly meal plans with grocery lists and 6 recipe pages", "24 dotted journal pages"],
  ideal="Anyone building healthier routines who wants to see patterns over time without opening five different apps.",
  faq=[("Is this a medical or fitness program?", "No. It's a journal and tracker for your own notes and habits. It doesn't give medical advice."),
       ("Is it dated?", "No, all trackers are undated. Write the month at the top and start whenever you like.")],
  picks=[4, 18, 35]),

 dict(n=5, slug="guided-gratitude-journal-365-prompts", theme="pastel", price=799, category="journals",
  title="Guided Gratitude Journal — 365 Daily Prompts, Digital & Undated",
  year=None, dated=False, week_start=None, orientation="portrait", hyperlinked=True, apps=PDF_APPS, formats=["pdf"],
  tags=["gratitude journal", "365 journal prompts", "guided journal", "digital gratitude journal", "daily journal prompts",
        "goodnotes journal", "self reflection journal", "mindfulness journal", "undated journal", "ipad journal",
        "journal prompts", "positivity journal", "pastel journal"],
  headline="Gratitude Journal", sub="365 guided prompts",
  summary="A guided digital gratitude journal with 365 original prompts, one for every day of the year, grouped into a monthly theme such as Fresh Starts, Love & Connection, Everyday Joy and Reflection & Celebration. Each page pairs the prompt with free-writing space and three lines for things you're grateful for.",
  inside=["365 prompt pages, each with a unique question written for this journal", "12 monthly themes, one per tab, with a clickable day index",
          "Space for a date, free writing and 'three things I'm grateful for' on every page", "Previous/next arrows to move day by day",
          "Undated, so you can start on any day"],
  ideal="Beginners who find a blank page intimidating, and longtime journalers who want fresh questions every day.",
  faq=[("Do I have to start in January?", "No. The journal is undated. Start with any month's theme or simply begin at Day 1."),
       ("Are the prompts repeated?", "No. All 365 prompts are different.")],
  picks=[3, 4, 200]),

 dict(n=6, slug="meal-planner-grocery-list-notebook", theme="sunny", price=699, category="wellness-planners",
  title="Digital Meal Planner & Grocery List Notebook — 52 Weekly Meal Plans",
  year=None, dated=False, week_start=None, orientation="portrait", hyperlinked=True, apps=PDF_APPS, formats=["pdf"],
  tags=["meal planner", "grocery list", "digital meal planner", "weekly meal plan", "recipe book",
        "goodnotes meal planner", "food planner", "meal prep planner", "family meal planner", "shopping list",
        "recipe cards", "kitchen planner", "dinner planner"],
  headline="Meal Planner", sub="52 weeks · grocery lists · recipes",
  summary="A digital meal planner that turns 'what's for dinner?' into a five-minute weekly habit. Plan breakfast, lunch, dinner and snacks for each day, then tick off the matching grocery list beside it while you shop.",
  inside=["52 weekly meal plans, each with a built-in grocery list by store section", "26 full-page grocery lists (8 categories)",
          "40 recipe pages for ingredients and method", "6 dinner-party menu planners with prep timelines", "9 notes pages"],
  ideal="Families, meal-preppers and anyone trying to waste less food and spend less at the store.",
  faq=[("Can I use it while shopping?", "Yes. Open it on your phone or tablet and tick the checkboxes as you go."),
       ("Is it dated?", "No, all 52 weeks are undated, so you can start any week.")],
  picks=[3, 5, 60]),

 dict(n=7, slug="2027-budget-planner-paycheck-bills", theme="botanical", price=1199, category="budget-planners",
  title="2027 Budget Planner — Paycheck, Bills, Savings & Debt Tracker (Digital)",
  year=2027, dated=True, week_start=None, orientation="portrait", hyperlinked=True, apps=PDF_APPS, formats=["pdf"],
  tags=["2027 budget planner", "digital budget planner", "bill tracker", "paycheck budget", "savings tracker",
        "debt payoff tracker", "finance planner", "goodnotes budget", "money planner", "expense tracker",
        "sinking funds", "monthly budget", "net worth tracker"],
  headline="2027 Budget Planner", sub="Paychecks · bills · savings · debt",
  summary="A 2027 digital budget planner organized by month, so every January to December tab holds that month's budget, paycheck plan and spending log. Year-level pages track your bills, net worth, savings goals and debt payoff in one place.",
  inside=["Year snapshot: income, spending, savings, debt paid and net worth for all 12 months", "Annual bill tracker (12 months × your bills, with paid checkboxes)",
          "4 quarterly net-worth pages", "12 monthly budgets (income, fixed bills, spending categories, summary)",
          "12 paycheck plans (4 paydays per page)", "24 expense logs", "Sinking funds page + 4 savings goal trackers",
          "Debt overview with snowball vs. avalanche guide + 4 debt payoff trackers"],
  ideal="Anyone starting a 2027 money reset: paying off debt, building an emergency fund or simply knowing where the money goes.",
  faq=[("Is this financial advice?", "No. It's a planner for organizing your own numbers. It explains common budgeting methods but doesn't recommend specific financial decisions."),
       ("Does it calculate totals automatically?", "No. It's a handwritten PDF planner, so you fill in the numbers yourself, which many people find keeps them more aware of their spending.")],
  picks=[3, 9, 12]),

 dict(n=8, slug="savings-challenge-pack-12", theme="rainbow", price=499, category="budget-planners",
  title="Savings Challenge Pack — 12 Money Challenges, Printable + Digital",
  year=None, dated=False, week_start=None, orientation="portrait", hyperlinked=True, apps=PDF_APPS, formats=["pdf"],
  tags=["savings challenge", "52 week challenge", "100 envelope challenge", "money saving challenge", "printable savings tracker",
        "digital savings tracker", "no spend challenge", "emergency fund tracker", "penny challenge", "budget printable",
        "savings goal", "money tracker", "goodnotes savings"],
  headline="12 Savings Challenges", sub="Printable + digital",
  summary="Twelve color-in savings challenges that make saving money visual and a little addictive. Each tracker shows the exact amount for every box, so you know your total before you start, from a $500 quick win to a $10,000 grid.",
  inside=["52-Week Challenge ($1,378)", "$1,000 in 100 Days", "$5,000 Savings Grid ($25/$50/$100 boxes)", "100 Envelope Challenge ($5,050)",
          "$10,000 Challenge", "$500 Quick Win", "$2,000 Holiday Fund", "26-Week Biweekly ($3,510)", "Penny Challenge, 365 days ($667.95)",
          "$3,000 Emergency Fund", "$1,500 Vacation Fund", "No-Spend Month (31 days)",
          "Digital version with a tabbed index + printable US Letter version"],
  ideal="Savers who like a visual goal, couples saving together, and anyone starting an emergency fund.",
  faq=[("Can I print these?", "Yes. A separate US Letter printable PDF is included alongside the digital version."),
       ("Are the totals accurate?", "Yes. Every total in the titles matches the sum of the boxes on the page.")],
  picks=[3, 5, 12]),

 dict(n=9, slug="debt-payoff-planner-snowball-avalanche", theme="berry", price=799, category="budget-planners",
  title="Debt Payoff Planner — Snowball & Avalanche Method Trackers (Digital)",
  year=None, dated=False, week_start=None, orientation="portrait", hyperlinked=True, apps=PDF_APPS, formats=["pdf"],
  tags=["debt payoff planner", "debt snowball", "debt avalanche", "debt tracker", "debt free planner",
        "digital budget planner", "credit card payoff", "loan tracker", "finance planner", "goodnotes budget",
        "payoff tracker", "money planner", "debt free journey"],
  headline="Debt Payoff Planner", sub="Snowball & avalanche",
  summary="A digital debt payoff planner that helps you choose a strategy (debt snowball or debt avalanche), list every balance and color in your progress one percent at a time. Monthly budgets and spending logs sit right next to the trackers, so the whole plan lives in one file.",
  inside=["Debt overview with a plain-English comparison of the snowball and avalanche methods", "Net-worth starting point page",
          "10 individual debt trackers (100-box progress grid + payment log)", "12 monthly budget pages", "Annual bill tracker + 6 paycheck plans",
          "12 spending logs", "36-month debt-free countdown + 6 'wins' journal pages"],
  ideal="Anyone paying down credit cards, car loans, student loans or medical bills who wants to stay motivated.",
  faq=[("What's the difference between snowball and avalanche?", "Snowball pays the smallest balance first for quick wins. Avalanche pays the highest interest rate first to save the most money. The planner explains both and lets you choose."),
       ("Is this financial advice?", "No. It's an organizer for your own plan.")],
  picks=[3, 6, 20]),

 dict(n=10, slug="life-dashboard-planner-goals-finance-habits", theme="dark", price=1199, category="digital-planners",
  title="Life Dashboard Planner — Goals, Finance, Habits & Weekly Planning (Dark Mode)",
  year=None, dated=False, week_start="monday", orientation="portrait", hyperlinked=True, apps=PDF_APPS, formats=["pdf"],
  tags=["life planner", "goal planner", "dark mode planner", "digital life planner", "vision board", "wheel of life",
        "habit tracker", "finance planner", "weekly planner", "goodnotes planner", "life dashboard",
        "personal planner", "undated planner"],
  headline="Life Dashboard", sub="Goals · money · habits · weeks",
  summary="An undated life-dashboard planner in an elegant dark design that puts your big-picture goals, money, habits and weekly planning in one hyperlinked file. It's the planner version of a 'life OS': review your life areas each quarter, then plan the week that moves you forward.",
  inside=["Vision board and quarterly goals", "4 wheel-of-life pages to rate 8 life areas each quarter",
          "Year money snapshot, 12 monthly budgets and a sinking-funds page", "12 monthly habit trackers + a year-in-pixels page",
          "52 undated weekly planning spreads", "12 brain-dump pages (do now / schedule / let go)", "Reading log + bookshelf tracker", "12 notes pages"],
  ideal="Goal-setters who want one place for the big picture and the weekly details, and anyone who prefers a dark screen.",
  faq=[("Is this a Notion template?", "No. It's a hyperlinked PDF planner for handwriting apps like GoodNotes and Notability, so no Notion account is needed."),
       ("Is it dated?", "No. Everything is undated, so you can start any week.")],
  picks=[3, 5, 50]),

 dict(n=11, slug="2027-rainbow-all-in-one-planner-stickers", theme="rainbow", price=1999, category="bundles",
  title="2027 Rainbow All-in-One Planner + 501 Digital Stickers Bundle",
  year=2027, dated=True, week_start="both", orientation="portrait", hyperlinked=True, apps=PDF_APPS, formats=["pdf", "png", "zip"],
  tags=["2027 digital planner", "rainbow planner", "planner bundle", "digital stickers", "all in one planner",
        "colorful planner", "goodnotes planner", "budget planner", "hyperlinked planner", "ipad planner",
        "daily planner 2027", "sticker bundle", "notability planner"],
  headline="2027 Rainbow Planner", sub="+ 501 matching stickers",
  summary="A bright, rainbow-tabbed 2027 all-in-one digital planner bundled with 501 matching digital stickers. It includes daily, weekly and monthly pages for the whole year plus a built-in budget section, so your schedule and money live in one colorful file.",
  inside=["2027 year overview, goals page, 12 monthly calendars and 12 habit/plan pages", "53 weekly spreads and 365 time-blocked daily pages",
          "Budget section: annual bill tracker + 12 monthly budgets", "10 notes pages", "Monday-start and Sunday-start versions",
          "501 rainbow stickers as transparent PNGs: 240 icon stickers, 120 labels, 62 date covers, 24 sticky notes, 24 headers, 19 month/day tabs and 12 trackers",
          "Sticker-book PDF for quick lasso copy-paste"],
  ideal="Color lovers and anyone who wants a complete, ready-to-decorate 2027 setup in a single purchase.",
  faq=[("How do I add the stickers?", "Drag the PNGs into your planner app (or GoodNotes Elements), or open the sticker-book PDF and lasso-copy what you need."),
       ("Is this the same planner as the 2027 Digital Planner?", "It has the same hyperlinked structure plus an added budget section, a rainbow design and the sticker pack.")],
  picks=[3, 6, 9]),

 dict(n=12, slug="2027-landscape-digital-planner-pastel", theme="pastel", price=1299, category="digital-planners",
  title="2027 Landscape Digital Planner — Pastel Tabs, Hyperlinked",
  year=2027, dated=True, week_start="both", orientation="landscape", hyperlinked=True, apps=PDF_APPS, formats=["pdf"],
  tags=["landscape planner", "2027 digital planner", "pastel planner", "horizontal planner", "goodnotes planner",
        "ipad landscape planner", "hyperlinked planner", "daily planner 2027", "weekly planner", "monthly planner",
        "notability planner", "cute planner", "dated planner"],
  headline="2027 Landscape Planner", sub="Pastel tabs · hyperlinked",
  summary="A 2027 digital planner designed for landscape mode, so it fills your tablet when it sits in a keyboard case or stand. Soft pastel tabs link every month, and the wide layout gives each week and day more room side by side.",
  inside=["Year overview (4×3 layout) with linked dates and a 2027 goals page", "12 monthly calendars + 12 plan & habit pages",
          "53 weekly spreads in a wide four-column layout", "365 landscape daily pages: schedule, priorities, to-do and notes side by side",
          "10 notes pages", "Monday-start and Sunday-start versions"],
  ideal="iPad and Android tablet users who work with a keyboard case or stand, or anyone who prefers a horizontal spread.",
  faq=[("Can I use it in portrait?", "It's designed for landscape and will appear smaller if you rotate to portrait. For a portrait layout, see the Minimal Neutral or Elegant planners."),
       ("Are the tabs clickable?", "Yes. Every tab, date and arrow is hyperlinked.")],
  picks=[3, 6, 9]),

 dict(n=13, slug="printable-planner-inserts-a5-letter", theme="minimal", price=999, category="digital-planners",
  title="Printable Planner Inserts — A5 & US Letter, 16 Undated Templates",
  year=None, dated=False, week_start=None, orientation="portrait", hyperlinked=False, apps=PDF_APPS + ["Print"], formats=["pdf"],
  tags=["printable planner", "planner inserts", "a5 planner inserts", "letter planner printable", "undated printable",
        "budget printable", "meal planner printable", "habit tracker printable", "minimal printable", "planner refills",
        "ring binder inserts", "printable templates", "home printable"],
  headline="Printable Planner Inserts", sub="A5 + US Letter · 16 templates",
  summary="Sixteen minimal, undated planner templates in two print-ready sizes, A5 and US Letter. Print as many copies as you need for a ring binder, disc planner or clipboard, or use them digitally.",
  inside=["Templates: month, week, day, habit tracker, budget, bill tracker, expense log, meal plan, grocery list, workout log, reading log, quarterly goals, brain dump, lined, dotted and grid",
          "A5 PDF (148 × 210 mm) and US Letter PDF (8.5 × 11 in)", "Clean black-and-neutral design that prints well in color or grayscale"],
  ideal="Paper planner lovers, teachers and families who want refillable pages they can print at home.",
  faq=[("Can I print unlimited copies?", "Yes, for your own personal use."),
       ("Do the pages have links?", "No. These are print-first pages, so they have no tabs or hyperlinks.")],
  picks=[2, 6, 9]),

 dict(n=14, slug="functional-sticker-book-png", theme="neutral", price=999, category="stickers",
  title="Functional Digital Sticker Book — 501 Pre-Cropped PNG Planner Stickers",
  year=None, dated=False, week_start=None, orientation=None, hyperlinked=False, apps=["GoodNotes", "Notability", "Noteshelf", "Samsung Notes", "Zinnia"], formats=["png", "zip"],
  tags=["digital stickers", "functional stickers", "goodnotes stickers", "planner stickers", "png stickers",
        "pre cropped stickers", "notability stickers", "icon stickers", "date covers", "sticky notes",
        "digital planner stickers", "neutral stickers", "sticker book"],
  headline="Functional Sticker Book", sub="501 pre-cropped PNG stickers",
  summary="A functional digital sticker book with 501 pre-cropped, transparent PNG stickers in warm neutral tones: icons, labels, date covers, sticky notes, headers, tabs and trackers. Every sticker has a white die-cut border and soft shadow, so it looks like a real sticker on your page.",
  inside=["240 icon stickers (60 icons × 4 colors): calendar, birthday, meeting, travel, pay day, workout and more", "120 label stickers (40 words × 3 colors)",
          "62 date covers (1–31 in 2 colors)", "24 sticky notes (plain and lined)", "24 section headers", "19 month and weekday tabs",
          "12 trackers (water, habit and progress bars)", "Sticker-book PDF (24 pages) for lasso copy-paste", "README with tips"],
  ideal="Digital planners who want practical, consistent stickers that work with any neutral or minimal planner.",
  faq=[("Do these come as a .goodnotes file?", "They come as transparent PNGs plus a sticker-book PDF, which work in GoodNotes and most other apps. You can add the PNGs to GoodNotes' sticker library yourself."),
       ("Can I use them commercially?", "They're for personal use, including sharing photos of your own planner on social media.")],
  picks=None),

 dict(n=15, slug="washi-tape-aesthetic-sticker-collection", theme="pastel", price=699, category="stickers",
  title="Washi Tape & Aesthetic Digital Sticker Collection — 166 PNGs",
  year=None, dated=False, week_start=None, orientation=None, hyperlinked=False, apps=["GoodNotes", "Notability", "Noteshelf", "Samsung Notes", "Zinnia"], formats=["png", "zip"],
  tags=["washi tape stickers", "digital washi tape", "aesthetic stickers", "goodnotes stickers", "digital stickers",
        "planner stickers", "png stickers", "pastel stickers", "doodle stickers", "paper clip stickers",
        "polaroid stickers", "journal stickers", "scrapbook stickers"],
  headline="Washi & Aesthetic Stickers", sub="166 pastel PNGs",
  summary="A pastel collection of 166 digital washi tapes and aesthetic decorations for journaling and planning: patterned tape strips with torn edges, paper clips, tape corners, torn notes, highlighter swashes, polaroid frames and hand-drawn-style doodles.",
  inside=["80 washi tape strips (10 patterns × 8 pastel colors)", "8 paper clips, 8 tape corners and 8 torn-paper notes",
          "8 highlighter swashes and 6 polaroid frames", "48 doodles (stars, hearts, sparkles, arrows, swirls, flowers and more)",
          "Sticker-book PDF (11 pages) + README"],
  ideal="Journalers and planners who love a cozy, scrapbook look.",
  faq=[("Are the washi tapes semi-transparent?", "Yes, they're slightly see-through, like real washi tape."),
       ("What size are the files?", "High-resolution transparent PNGs that look crisp on Retina screens.")],
  picks=None),

 dict(n=16, slug="linen-dotted-journal-12-sections", theme="neutral", price=899, category="journals",
  title="Linen Dotted Digital Journal — 12 Tabbed Sections, 240 Dot-Grid Pages",
  year=None, dated=False, week_start=None, orientation="portrait", hyperlinked=True, apps=PDF_APPS + EINK, formats=["pdf"],
  tags=["dotted journal", "digital bullet journal", "dot grid notebook", "digital notebook", "goodnotes notebook",
        "bullet journal", "tabbed notebook", "remarkable notebook", "kindle scribe notebook", "ipad journal",
        "dot grid journal", "notes notebook", "neutral journal"],
  headline="Dotted Journal", sub="12 sections · 240 dot-grid pages",
  summary="A warm, linen-toned digital dotted journal with 12 tabbed sections (Ideas, Goals, Travel, Recipes, Reading, Health, Money, Work, Projects, Lists, Memories and Doodles) and 20 dot-grid pages in each. It's ideal for digital bullet journaling, note-taking and collecting ideas.",
  inside=["12 color-coded tabs, each linking to its section", "A clickable page index for every section", "240 dot-grid pages (20 per section)",
          "Light dots that guide without distracting", "Works on e-ink tablets like reMarkable, Kindle Scribe and Boox"],
  ideal="Bullet journalers, list-makers and anyone who wants an organized notebook instead of one endless file.",
  faq=[("Can I rename the sections?", "The tab names are printed on the page, but you can write over or sticker the section title pages to rename them."),
       ("Does it work on reMarkable?", "Yes. It's a standard PDF and the links work on most e-ink tablets that support PDF links.")],
  picks=[3, 4, 30]),

 dict(n=17, slug="2027-elegant-planner-gold-ivory", theme="gold", price=1799, category="digital-planners",
  title="2027 Elegant Digital Planner — Gold & Ivory Edition, Hyperlinked",
  year=2027, dated=True, week_start="both", orientation="portrait", hyperlinked=True, apps=PDF_APPS, formats=["pdf"],
  tags=["2027 digital planner", "elegant planner", "gold planner", "luxury planner", "ivory planner",
        "goodnotes planner", "hyperlinked planner", "ipad planner", "daily planner 2027", "weekly planner",
        "monthly planner", "dated planner", "notability planner"],
  headline="2027 Elegant Planner", sub="Gold & Ivory edition",
  summary="A refined 2027 digital planner in warm ivory with soft gold tabs and serif typography. It's the complete hyperlinked system, from year overview to monthly calendars, weekly spreads and 365 daily pages, styled to feel like a luxury paper planner on your tablet.",
  inside=["Year overview and 2027 goals & vision page", "12 monthly calendars with plan & habit pages", "53 weekly spreads",
          "365 daily pages with schedule, priorities, to-do, notes and trackers", "10 notes pages",
          "Monday-start and Sunday-start versions"],
  ideal="Anyone who wants their planner to feel special, and makes a thoughtful digital gift.",
  faq=[("Is the gold real foil?", "It's a digital design in gold tones. Nothing physical is shipped."),
       ("How is this different from the Minimal Neutral planner?", "Same complete page structure with a different design: ivory pages, gold tabs and an elegant edition cover.")],
  picks=[3, 6, 9]),

 dict(n=18, slug="subject-notebook-10-tabs-cornell-grid", theme="berry", price=599, category="notebooks",
  title="Digital Subject Notebook — 10 Tabs with Cornell, Lined & Grid Paper",
  year=None, dated=False, week_start=None, orientation="portrait", hyperlinked=True, apps=PDF_APPS + EINK, formats=["pdf"],
  tags=["digital notebook", "subject notebook", "cornell notes", "goodnotes notebook", "student notebook",
        "tabbed notebook", "college notebook", "grid paper", "lined notebook", "note taking template",
        "ipad notebook", "study notebook", "digital binder"],
  headline="Subject Notebook", sub="10 tabs · Cornell + lined + grid",
  summary="A 10-subject digital notebook for students and lifelong learners. Each tabbed subject includes Cornell-method note pages, lined pages and grid paper, so lecture notes, essays and math or science work all stay organized in one file.",
  inside=["10 color-coded subject tabs with a page index each", "100 Cornell note pages (cue column, notes, summary)",
          "100 lined pages", "100 grid pages", "312 pages total"],
  ideal="High school and college students, online learners and anyone taking structured notes.",
  faq=[("What are Cornell notes?", "A note-taking layout with a narrow cue column for questions and keywords, a main notes area and a summary box at the bottom. It's designed to make reviewing easier."),
       ("Can I add more pages?", "Yes. Duplicate any page inside your app.")],
  picks=[3, 5, 15]),

 dict(n=19, slug="2026-2027-academic-student-planner", theme="ocean", price=1099, category="student-planners",
  title="2026–2027 Academic Student Planner — Digital, Hyperlinked (August to July)",
  year=2027, dated=True, week_start="both", orientation="portrait", hyperlinked=True, apps=PDF_APPS, formats=["pdf"],
  tags=["student planner", "academic planner 2026 2027", "school planner", "college planner", "digital student planner",
        "assignment tracker", "goodnotes student planner", "homework planner", "exam planner", "weekly planner",
        "class schedule", "university planner", "hyperlinked planner"],
  headline="Academic Student Planner", sub="Aug 2026 – Jul 2027",
  summary="A 2026–2027 academic digital planner that runs from August 2026 to July 2027, matching the school year. Vertical weekly pages keep classes and homework visible at a glance, and a School tab holds your timetables, assignment trackers, exam countdowns and grades.",
  inside=["School-year overview (Aug–Jul) and goals page", "12 monthly calendars + 12 plan & habit pages",
          "53 vertical weekly spreads with checklists", "2 class timetables (semester 1 and 2)", "6 assignment trackers",
          "Exam countdown page and 3 grade trackers", "10 notes pages", "Monday-start and Sunday-start versions"],
  ideal="High school and college students, homeschoolers and grad students.",
  faq=[("When does it start?", "August 2026, and it runs through July 2027."),
       ("Does it include daily pages?", "No. It uses weekly spreads, which most students prefer for tracking classes and homework.")],
  picks=[3, 6, 100]),

 dict(n=20, slug="exam-study-planner-revision-tracker", theme="pastel", price=599, category="student-planners",
  title="Exam Study Planner & Revision Tracker — Digital Study Planner",
  year=None, dated=False, week_start=None, orientation="portrait", hyperlinked=True, apps=PDF_APPS, formats=["pdf"],
  tags=["study planner", "revision planner", "exam planner", "study tracker", "pomodoro planner",
        "student planner", "goodnotes study planner", "finals planner", "gcse revision", "college study planner",
        "cornell notes", "study schedule", "exam countdown"],
  headline="Exam Study Planner", sub="Countdowns · revision · focus",
  summary="A digital exam study planner for finals season. Count down to each exam, rate your confidence topic by topic, plan focused study sessions with a 25-minute focus-session tracker and keep Cornell notes, all in one tabbed file.",
  inside=["2 exam countdown pages (6 exams each) + an exam timetable", "10 revision trackers with a 5-point confidence scale and 3 review checkboxes per topic",
          "40 study-session pages (goal, 8 focus-session circles, topics, notes)", "20 Cornell note pages", "2 grade trackers"],
  ideal="Students preparing for finals, GCSEs, A-levels, AP exams, the bar or professional certifications.",
  faq=[("What is a focus session?", "A focus session is 25 minutes of focused study followed by a short break (often called the Pomodoro technique). Color in a circle for each session you complete."),
       ("Is it dated?", "No. Use it for any exam season.")],
  picks=[3, 9, 20]),

 dict(n=21, slug="free-weekly-planner-sampler", theme="neutral", price=0, category="weekly-planners",
  title="Free Weekly Planner Sampler — Try a Month of Digital Planning",
  year=None, dated=False, week_start="monday", orientation="portrait", hyperlinked=True, apps=PDF_APPS, formats=["pdf"],
  tags=["free digital planner", "free weekly planner", "free goodnotes planner", "digital planner sample", "free planner pdf",
        "undated weekly planner", "free ipad planner", "habit tracker", "beginner digital planner", "free notability planner",
        "weekly planner", "digital planning", "free download"],
  headline="Free Weekly Planner", sub="Try a month of digital planning",
  summary="A free, hyperlinked weekly planner sampler for trying digital planning before you commit. You get an undated month, four weekly spreads, a habit tracker and notes pages, all with clickable tabs just like the full planners.",
  inside=["Undated month overview", "4 undated weekly spreads with a focus box", "Monthly habit tracker", "3 notes pages", "Quick how-to page"],
  ideal="First-time digital planners who want to see how hyperlinks work in GoodNotes, Notability or Samsung Notes.",
  faq=[("Is it really free?", "Yes. Create a free account, click 'Get it free' and it appears in your Library."),
       ("What's in the full version?", "The full planners include all 52 or 53 weeks, daily pages, monthly calendars and more.")],
  picks=[2, 4, 6]),

 dict(n=22, slug="2026-2027-teacher-lesson-planner", theme="sunny", price=1399, category="student-planners",
  title="2026–2027 Teacher Lesson Planner — Digital Weekly Lesson Plans, Gradebook & Seating Charts",
  year=2027, dated=True, week_start="monday", orientation="portrait", hyperlinked=True, apps=PDF_APPS, formats=["pdf"],
  tags=["teacher planner", "lesson planner", "teacher planner 2026 2027", "digital teacher planner", "lesson plan template",
        "gradebook", "seating chart", "goodnotes teacher planner", "school year planner", "teacher organizer",
        "homeschool planner", "weekly lesson plan", "classroom planner"],
  headline="Teacher Lesson Planner", sub="Aug 2026 – Jul 2027",
  summary="A 2026–2027 digital teacher planner with a weekly lesson-plan grid for every school week from August 2026 to July 2027. A Classroom tab keeps gradebooks, seating charts, parent contact logs and your timetable a tap away.",
  inside=["School-year overview and goals page", "12 monthly calendars + 12 plan pages",
          "53 weekly lesson-plan grids (Mon–Fri × lesson, objectives, activities, materials, homework)",
          "6 gradebook pages (student × 10 assessments)", "4 seating charts", "3 parent contact logs", "Class timetable", "10 notes pages"],
  ideal="K–12 teachers, homeschool parents, tutors and teaching assistants.",
  faq=[("Is it Monday start?", "Yes. Lesson weeks run Monday to Friday."),
       ("Can I use it for several classes?", "Yes. Each weekly grid has five rows you can relabel, and there are six gradebook pages.")],
  picks=[3, 6, 15]),

 dict(n=23, slug="reading-journal-book-tracker", theme="berry", price=699, category="journals",
  title="Digital Reading Journal & Book Tracker — 50 Book Reviews, Reading Log & Bookshelf",
  year=None, dated=False, week_start=None, orientation="portrait", hyperlinked=True, apps=PDF_APPS, formats=["pdf"],
  tags=["reading journal", "book tracker", "reading log", "book journal", "digital reading journal",
        "goodnotes reading journal", "book review template", "tbr list", "bookshelf tracker", "reading challenge",
        "bookish gift", "book lover", "reading planner"],
  headline="Reading Journal", sub="50 reviews · log · bookshelf",
  summary="A digital reading journal for book lovers: log every book, color in a spine on your bookshelf page, write a full review with a 5-star rating and collect your favorite quotes. A 52-book reading challenge keeps you on track all year.",
  inside=["3 reading log pages", "Bookshelf page with 48 spines to color", "50 book review pages (cover box, details, rating, quote, thoughts)",
          "4 to-be-read lists", "10 dotted pages for quotes", "52-book reading challenge tracker"],
  ideal="Readers, book clubs and anyone with a growing TBR pile.",
  faq=[("Can I add book cover images?", "Yes. Paste a photo of the cover into the cover box on each review page."),
       ("Is this a Notion template?", "No. It's a hyperlinked PDF for handwriting apps.")],
  picks=[3, 9, 60]),

 dict(n=24, slug="holiday-gift-planner", theme="berry", price=599, category="digital-planners",
  title="Holiday & Gift Planner — Digital Christmas Organizer with Budget & Menus",
  year=None, dated=False, week_start=None, orientation="portrait", hyperlinked=True, apps=PDF_APPS, formats=["pdf"],
  tags=["holiday planner", "christmas planner", "gift planner", "gift list", "digital holiday planner",
        "christmas budget", "christmas card list", "holiday menu planner", "goodnotes christmas", "christmas organizer",
        "party planner", "advent countdown", "holiday budget"],
  headline="Holiday & Gift Planner", sub="Gifts · budget · cards · menus",
  summary="A digital holiday planner that keeps the busiest season organized: a 25-day countdown, gift lists with budgets and bought/wrapped checkboxes, a holiday budget, card list, menu planners, event planners and memory pages for photos and traditions.",
  inside=["25-day holiday countdown", "4 gift-list pages (recipient, idea, budget, spent, bought, wrapped)", "2 holiday budget pages",
          "2 card lists (sent and received)", "3 menu planners with shopping lists and prep timelines", "4 event planners", "2 memories pages with photo boxes", "6 notes pages"],
  ideal="Gift-givers, holiday hosts and anyone who wants to enjoy the season without overspending.",
  faq=[("Is it only for Christmas?", "No. It works for any holiday or gift-giving season, including Hanukkah, Eid, Diwali, birthdays and weddings."),
       ("Is it dated?", "No. Reuse it every year.")],
  picks=[3, 5, 20]),
]
# fmt: on

APPS_NOTE = {
    "pdf": "a hyperlinked PDF you can import into any PDF annotation app",
}


def description(item, stats):
    parts = [item["summary"], ""]
    parts.append("WHAT'S INSIDE")
    parts += [f"• {x}" for x in item["inside"]]
    parts.append("")
    parts.append("WHO IT'S FOR")
    parts.append(item["ideal"])
    parts.append("")
    parts.append("SPECS")
    pages = stats.get("pages")
    if pages:
        parts.append(f"• {pages} pages" + (" per version" if len(stats["files"]) > 1 and item["formats"] == ["pdf"] else ""))
    if item.get("orientation"):
        parts.append(f"• {item['orientation'].capitalize()} layout sized for tablets (3:4 ratio)" if item["slug"] != "printable-planner-inserts-a5-letter"
                     else "• Print-ready A5 and US Letter")
    if item["hyperlinked"]:
        parts.append("• Fully hyperlinked: tabs, calendars, indexes and arrows are tappable")
    parts.append(f"• Works with: {', '.join(item['apps'])}")
    files = stats["files"]
    parts.append(f"• Files included: {len(files)} ({', '.join(files)})")
    parts.append("")
    parts.append("HOW YOU'LL RECEIVE IT")
    parts.append("This is a digital download. After checkout, your files appear in Purchases & downloads, ready to save to your tablet. Nothing physical is shipped.")
    if "pdf" in item["formats"] and item["hyperlinked"]:
        parts.append("To use the links in GoodNotes, tap with your finger or switch to read-only mode. In Notability, deselect your pen first.")
    parts.append("")
    parts.append("FAQ")
    for q, a in item["faq"]:
        parts.append(f"Q: {q}")
        parts.append(f"A: {a}")
    parts.append("")
    parts.append("Personal use only. Please don't share or resell the files. Designed by Digital Daily Planners.")
    return "\n".join(parts)


def build():
    stats = json.load(open(os.path.join(OUT, "stats.json")))
    out = []
    for it in L:
        st = stats[it["slug"]]
        d = description(it, st)
        assert len(it["title"]) <= 140, it["title"]
        assert len(it["tags"]) <= 13 and all(len(t) <= 30 for t in it["tags"]), it["slug"]
        assert len(d) <= 10000
        out.append({**{k: v for k, v in it.items() if k not in ("summary", "inside", "ideal", "faq")},
                    "description": d, "files": st["files"], "pages": st.get("pages")})
    json.dump(out, open(os.path.join(OUT, "listings.json"), "w"), indent=1, ensure_ascii=False)
    return out


if __name__ == "__main__":
    o = build()
    words = [len(x["description"].split()) for x in o]
    print(len(o), "listings; description words min/avg/max:", min(words), sum(words) // len(words), max(words))
    print(o[0]["description"])
