// Sample marketplace data used only in demo mode (no Supabase configured).
// Shop and product names are fictional.
import type { Plan, Product, Review, Shop } from "@/integrations/supabase/types";

export const DEMO_PLANS: Plan[] = [
  { id: "free", name: "Starter", price_monthly_cents: 0, commission_bps: 1000, max_listings: 10, max_file_mb: 100, sort_order: 1,
    features: ["Up to 10 listings", "10% platform fee per sale", "100 MB per file", "Your own shop page", "Instant secure delivery"] },
  { id: "pro", name: "Pro", price_monthly_cents: 1200, commission_bps: 500, max_listings: 100, max_file_mb: 500, sort_order: 2,
    features: ["Up to 100 listings", "5% platform fee per sale", "500 MB per file", "Sales analytics", "Featured-shop eligibility", "Priority support"] },
  { id: "studio", name: "Studio", price_monthly_cents: 2900, commission_bps: 0, max_listings: null, max_file_mb: 2000, sort_order: 3,
    features: ["Unlimited listings", "0% platform fee", "2 GB per file", "Advanced analytics", "Homepage spotlight rotation", "Early access to new features"] },
];

const iso = (daysAgo: number) => new Date(Date.UTC(2026, 11, 7) - daysAgo * 86400000).toISOString();

const shop = (i: number, slug: string, name: string, tagline: string, plan: Shop["plan_id"], rating: number, count: number, sales: number): Shop => ({
  id: `00000000-0000-4000-8000-00000000000${i}`,
  owner_id: `demo-owner-${i}`,
  slug, name, tagline,
  description: `${name} designs digital planners for people who love writing by hand on a tablet. Every planner is fully hyperlinked, tested in GoodNotes and Notability, and comes with free updates.`,
  logo_url: null, banner_url: null, plan_id: plan, payouts_enabled: true,
  rating_avg: rating, rating_count: count, sales_count: sales, created_at: iso(400 - i * 30),
});

export const DEMO_SHOPS: Shop[] = [
  shop(1, "paper-moon-studio", "Paper Moon Studio", "Minimal planners for calm, focused days", "studio", 4.9, 1284, 8210),
  shop(2, "sage-and-spruce", "Sage & Spruce", "Botanical planners & wellness journals", "pro", 4.8, 642, 3120),
  shop(3, "little-ledger-co", "Little Ledger Co.", "Budget planners that make money simple", "pro", 4.9, 911, 5402),
  shop(4, "daybreak-digital", "Daybreak Digital", "Colorful all-in-one planners", "free", 4.7, 208, 960),
  shop(5, "inkwell-atelier", "Inkwell Atelier", "Elegant journals & sticker books", "studio", 4.9, 1530, 10240),
  shop(6, "study-bloom", "Study Bloom", "Academic planners for students", "free", 4.8, 377, 1650),
];

type Seed = [string, number, string, string[], number | null, boolean, number, number, string[], string];
// [title, price, category, apps, year, dated, rating, ratingCount, tags, shopIndex(1-6)]
const SEEDS: Seed[] = [
  ["2027 Digital Planner — Minimal Neutral, Hyperlinked", 1499, "digital-planners", ["GoodNotes", "Notability", "Noteshelf", "Samsung Notes"], 2027, true, 4.9, 2140, ["2027 planner", "minimal", "neutral", "ipad planner"], "1"],
  ["Undated Daily Planner with Time Blocking", 899, "daily-planners", ["GoodNotes", "Notability", "Xodo"], null, false, 4.8, 512, ["undated", "time blocking", "daily"], "1"],
  ["Weekly Dashboard Planner — Vertical Layout", 999, "weekly-planners", ["GoodNotes", "Notability", "Noteshelf"], 2027, true, 4.9, 803, ["weekly", "vertical", "dashboard"], "1"],
  ["Botanical Wellness Journal & Habit Tracker", 1299, "wellness-planners", ["GoodNotes", "Notability", "Samsung Notes"], null, false, 4.8, 431, ["wellness", "habit tracker", "botanical"], "2"],
  ["Guided Gratitude Journal — 365 Prompts", 799, "journals", ["GoodNotes", "Notability", "Zinnia"], null, false, 4.9, 290, ["gratitude", "journal prompts", "self care"], "2"],
  ["Meal Planner & Grocery List Notebook", 699, "wellness-planners", ["GoodNotes", "Notability"], null, false, 4.7, 188, ["meal planner", "grocery list"], "2"],
  ["2027 Budget Planner — Paycheck & Bills Tracker", 1199, "budget-planners", ["GoodNotes", "Notability", "Noteshelf", "Xodo"], 2027, true, 4.9, 1560, ["budget", "finance", "bill tracker", "savings"], "3"],
  ["Savings Challenge Pack — 12 Printable + Digital", 499, "budget-planners", ["GoodNotes", "Notability", "Canva"], null, false, 4.8, 640, ["savings challenge", "money"], "3"],
  ["Debt Payoff Planner — Snowball & Avalanche", 799, "budget-planners", ["GoodNotes", "Notability"], null, false, 4.9, 377, ["debt payoff", "snowball"], "3"],
  ["Notion Life OS — Finance + Habits Dashboard", 2400, "notion-templates", ["Notion"], null, false, 4.8, 212, ["notion template", "life os", "dashboard"], "3"],
  ["All-in-One 2027 Rainbow Planner + 3,000 Stickers", 1999, "bundles", ["GoodNotes", "Notability", "Samsung Notes", "Noteshelf"], 2027, true, 4.7, 655, ["bundle", "colorful", "stickers"], "4"],
  ["Landscape Digital Planner — Pastel Tabs", 1299, "digital-planners", ["GoodNotes", "Notability", "Samsung Notes"], 2027, true, 4.7, 233, ["landscape", "pastel", "tabs"], "4"],
  ["Canva Editable Planner Template — 120 Pages", 1499, "canva-templates", ["Canva"], null, false, 4.6, 98, ["canva", "editable", "printable"], "4"],
  ["Functional Sticker Book — 1,200 Pre-cropped PNGs", 999, "stickers", ["GoodNotes", "Notability", "Samsung Notes"], null, false, 4.9, 3120, ["stickers", "functional", "png"], "5"],
  ["Washi Tape & Aesthetic Sticker Collection", 699, "stickers", ["GoodNotes", "Notability"], null, false, 4.9, 1402, ["washi", "aesthetic", "stickers"], "5"],
  ["Linen Dotted Journal — 12 Tabbed Sections", 899, "journals", ["GoodNotes", "Notability", "reMarkable", "Kindle Scribe"], null, false, 4.8, 520, ["dotted", "bullet journal", "linen"], "5"],
  ["2027 Elegant Planner — Gold & Ivory Edition", 1799, "digital-planners", ["GoodNotes", "Notability", "Noteshelf"], 2027, true, 4.9, 988, ["elegant", "gold", "2027 planner"], "5"],
  ["Subject Notebook — 10 Tabs, Cornell + Grid Paper", 599, "notebooks", ["GoodNotes", "Notability", "Samsung Notes", "Boox"], null, false, 4.8, 742, ["notebook", "cornell notes", "students"], "6"],
  ["2026–2027 Academic Student Planner", 1099, "student-planners", ["GoodNotes", "Notability", "Samsung Notes"], 2027, true, 4.8, 610, ["academic", "student", "assignment tracker"], "6"],
  ["Exam Study Planner & Revision Tracker", 599, "student-planners", ["GoodNotes", "Notability"], null, false, 4.7, 154, ["study planner", "exam", "revision"], "6"],
  ["Free Weekly Planner Sampler", 0, "weekly-planners", ["GoodNotes", "Notability", "Xodo", "Samsung Notes"], null, false, 4.8, 2280, ["free", "sampler", "weekly"], "1"],
  ["Teacher Lesson Planner 2026–2027", 1399, "student-planners", ["GoodNotes", "Notability"], 2027, true, 4.9, 233, ["teacher", "lesson plan"], "6"],
  ["Notion Student Hub — Classes, Notes & Deadlines", 1200, "notion-templates", ["Notion"], null, false, 4.7, 189, ["notion", "student"], "6"],
  ["Holiday & Gift Planner — Seasonal Stickers Included", 599, "digital-planners", ["GoodNotes", "Notability"], null, false, 4.8, 302, ["holiday", "gift planner", "christmas"], "4"],
];

export const DEMO_PRODUCTS: Product[] = SEEDS.map((s, i) => {
  const [title, price, category, apps, year, dated, rating, ratingCount, tags, shopIdx] = s;
  const sh = DEMO_SHOPS[Number(shopIdx) - 1];
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 70);
  const isLink = category === "notion-templates" || category === "canva-templates";
  return {
    id: `10000000-0000-4000-8000-${String(i + 1).padStart(12, "0")}`,
    shop_id: sh.id,
    slug,
    title,
    description:
      `${title} by ${sh.name}.\n\n` +
      (isLink
        ? "After purchase you'll get an instant link to duplicate the template into your own account. Step-by-step setup instructions are included.\n\n"
        : "Fully hyperlinked: tap the tabs to jump between years, months, weeks and days. Import the PDF into your favorite note-taking app and start writing with your stylus right away.\n\n") +
      "What's included:\n• Main file with all pages\n• Quick-start guide\n• Free lifetime updates\n\nThis is a digital product. Nothing physical will be shipped.",
    price_cents: price,
    currency: "usd",
    category,
    compatible_apps: apps,
    formats: isLink ? [category === "notion-templates" ? "notion-link" : "canva-link"] : category === "stickers" ? ["png", "goodnotes", "zip"] : ["pdf"],
    planner_year: year,
    dated,
    week_start: isLink || category === "stickers" ? null : "both",
    orientation: category === "stickers" || isLink ? null : title.includes("Landscape") ? "landscape" : "portrait",
    hyperlinked: !isLink && category !== "stickers",
    page_count: isLink ? null : 120 + ((i * 37) % 400),
    tags,
    cover_url: null,
    preview_urls: [],
    status: "published",
    rating_avg: rating,
    rating_count: ratingCount,
    sales_count: Math.round(ratingCount * 3.4),
    favorites_count: Math.round(ratingCount * 1.7),
    published_at: iso(i * 9),
    created_at: iso(i * 9),
    shop: { id: sh.id, slug: sh.slug, name: sh.name, rating_avg: sh.rating_avg, rating_count: sh.rating_count, plan_id: sh.plan_id },
  };
});

const REVIEW_TEXT: [number, string, string][] = [
  [5, "Maya", "The hyperlinks work perfectly in GoodNotes and the layout is so calming. I've used it every single day since I bought it."],
  [5, "Jordan", "Exactly what I needed. Setup took two minutes and the quick-start guide answered every question."],
  [4, "Priya", "Beautiful design and great value. I wish there were a few more color options, but I'm still very happy."],
  [5, "Elena", "Third planner I've bought from this shop. The quality is consistently amazing."],
  [5, "Sam", "Works great on my Samsung tablet too. The instant download was super easy."],
];

export function demoReviews(productId: string): Review[] {
  const n = parseInt(productId.slice(-2), 10) || 1;
  return REVIEW_TEXT.map(([rating, name, body], i) => ({
    id: `${productId}-r${i}`,
    product_id: productId,
    rating,
    body,
    reviewer_name: name,
    created_at: iso(3 + ((i * 11 + n) % 60)),
  }));
}
