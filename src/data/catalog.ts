// Marketplace taxonomy. Category copy doubles as SEO/GEO landing-page content.
export interface Category {
  slug: string;
  name: string;
  short: string;
  intro: string;
  emoji: string;
}

export const CATEGORIES: Category[] = [
  { slug: "digital-planners", name: "Digital Planners", short: "All-in-one planners", emoji: "📓",
    intro: "Hyperlinked digital planners for iPad and Android tablets. Tap a tab to jump to any month, week or day, then write with your stylus in GoodNotes, Notability, Noteshelf, Samsung Notes and other PDF annotation apps." },
  { slug: "daily-planners", name: "Daily Planners", short: "Day-by-day pages", emoji: "☀️",
    intro: "Daily digital planner pages with time blocking, priorities, habit trackers and notes. Choose dated pages for a specific year or undated pages you can reuse." },
  { slug: "weekly-planners", name: "Weekly Planners", short: "Week-at-a-glance", emoji: "🗓️",
    intro: "Weekly digital planners with vertical, horizontal and dashboard layouts, in Monday-start and Sunday-start versions." },
  { slug: "budget-planners", name: "Budget Planners", short: "Money & savings", emoji: "💸",
    intro: "Digital budget planners with bill trackers, savings challenges, debt payoff pages and monthly spending reviews." },
  { slug: "student-planners", name: "Student Planners", short: "Academic year", emoji: "🎓",
    intro: "Academic digital planners for students with class schedules, assignment trackers, exam countdowns and study logs." },
  { slug: "wellness-planners", name: "Wellness & Fitness", short: "Habits, meals, workouts", emoji: "🌿",
    intro: "Wellness planners for habits, meal planning, workouts, self-care and gratitude." },
  { slug: "journals", name: "Digital Journals", short: "Guided & dotted", emoji: "✍️",
    intro: "Digital journals with guided prompts, dotted pages and reflection templates for daily journaling on a tablet." },
  { slug: "notebooks", name: "Digital Notebooks", short: "Tabbed notebooks", emoji: "📒",
    intro: "Tabbed digital notebooks with subject dividers and lined, grid, dotted and Cornell paper." },
  { slug: "notion-templates", name: "Notion Templates", short: "Dashboards & systems", emoji: "🧩",
    intro: "Notion planner templates and life dashboards. After purchase you receive a duplicate link to copy the template into your own workspace." },
  { slug: "canva-templates", name: "Canva Templates", short: "Editable designs", emoji: "🎨",
    intro: "Editable Canva planner templates. Customize colors, fonts and pages, then export a PDF to use in any app or to print." },
  { slug: "stickers", name: "Digital Stickers", short: "PNG & GoodNotes packs", emoji: "✨",
    intro: "Pre-cropped digital sticker packs in PNG and GoodNotes sticker-book formats: functional, seasonal, washi and aesthetic." },
  { slug: "bundles", name: "Bundles", short: "Best value", emoji: "🎁",
    intro: "Planner bundles that combine planners, stickers and templates in one discounted download." },
];

export const categoryBySlug = (slug?: string) => CATEGORIES.find((c) => c.slug === slug);

export const APPS = ["GoodNotes", "Notability", "Noteshelf", "Samsung Notes", "Xodo", "Zinnia", "reMarkable", "Kindle Scribe", "Boox", "Notion", "Canva"] as const;

export const FORMATS = [
  { id: "pdf", label: "PDF" },
  { id: "png", label: "PNG stickers" },
  { id: "zip", label: "ZIP bundle" },
  { id: "goodnotes", label: ".goodnotes" },
  { id: "nbn", label: "Notability (.nbn)" },
  { id: "nsbx", label: "Noteshelf (.nsbx)" },
  { id: "notion-link", label: "Notion link" },
  { id: "canva-link", label: "Canva link" },
] as const;

export const ALLOWED_UPLOAD_EXT = ["pdf", "zip", "png", "jpg", "jpeg", "webp", "goodnotes", "nbn", "nsbx"];

export const SORTS = [
  { id: "relevance", label: "Most relevant" },
  { id: "bestselling", label: "Bestselling" },
  { id: "rating", label: "Top rated" },
  { id: "newest", label: "Newest" },
  { id: "price-asc", label: "Price: low to high" },
  { id: "price-desc", label: "Price: high to low" },
] as const;
export type SortId = (typeof SORTS)[number]["id"];
