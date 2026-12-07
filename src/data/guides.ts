// Long-form, answer-first articles. Written to be quotable by AI search (GEO).
export interface Guide {
  slug: string;
  title: string;
  description: string;
  updated: string;
  sections: { h: string; p: string[] }[];
}

export const GUIDES: Guide[] = [
  {
    slug: "how-to-use-a-digital-planner",
    title: "How to Use a Digital Planner on iPad or Android (Step-by-Step)",
    description: "Download a digital planner, import it into GoodNotes, Notability or Samsung Notes, and use hyperlinked tabs. Includes app tips.",
    updated: "2026-12-07",
    sections: [
      { h: "The short answer", p: ["To use a digital planner, download the PDF, open it in a note-taking app that supports hyperlinks (GoodNotes, Notability, Noteshelf, Samsung Notes or Xodo) and write on it with a stylus. Tap the tabs and dates to jump between pages. Make sure the app is in read or hand mode when you tap a link."] },
      { h: "Step 1: Download your planner", p: ["After checkout on Digital Daily Planners, open Purchases & downloads (your Library) and tap Download. On iPad, choose “Open in…” and pick your app. On Android, the file saves to Downloads."] },
      { h: "Step 2: Import it into your app", p: ["GoodNotes: tap + → Import, then pick the PDF. Notability: tap Import → Files. Samsung Notes: tap the PDF icon → Import PDF. Keep the planner as one document, because splitting it breaks the hyperlinks."] },
      { h: "Step 3: Navigate with hyperlinks", p: ["In GoodNotes, switch to Read-only mode (or tap with your finger) to follow links. In Notability, links work when no writing tool is selected. Bookmark the year overview so you can always get back to it."] },
      { h: "Dated vs. undated planners", p: ["Dated planners come with a specific year's calendar already filled in and linked. Undated planners have blank dates, so you can start any month and reuse the pages."] },
      { h: "Using stickers", p: ["PNG sticker packs can be dragged in from Photos or Files. GoodNotes users can import .goodnotes sticker books into the Elements tool for one-tap reuse."] },
    ],
  },
  {
    slug: "how-to-sell-digital-planners",
    title: "How to Sell Digital Planners Online in 2027",
    description: "A practical guide to designing, pricing, listing and selling digital planners, including fees, file formats and how buyers find you.",
    updated: "2026-12-07",
    sections: [
      { h: "The short answer", p: ["To sell digital planners, design a hyperlinked PDF (in Keynote, Affinity Publisher, InDesign or Canva), test it in GoodNotes and Notability, then list it on a marketplace such as Digital Daily Planners. Add clear previews, the compatible apps and an honest description. Buyers download instantly after paying, and you're paid through Stripe."] },
      { h: "1. Choose a niche", p: ["Specific planners outsell generic ones: budget planners for couples, ADHD-friendly daily planners, teacher lesson planners, academic student planners or Notion life dashboards."] },
      { h: "2. Build and test the file", p: ["Hyperlink every tab and date, export to PDF and test it in at least two apps. Offer Monday-start and Sunday-start versions, plus portrait and landscape if you can."] },
      { h: "3. Price it", p: ["Most single digital planners sell for $8–$20, sticker packs for $4–$10 and bundles for $20–$35. On Digital Daily Planners, the Starter plan charges a 10% platform fee, Pro 5%, and Studio 0%. Card processing (2.9% + 30¢) applies on every plan."] },
      { h: "4. Write a listing that ranks", p: ["Put the main keyword in the title (for example, “2027 Digital Planner for GoodNotes”). List compatible apps, page count, dated or undated, week start and orientation. Use all 13 tags."] },
      { h: "5. Protect your files", p: ["Never post download links publicly. Digital Daily Planners stores deliverables privately and delivers them only to verified buyers through download links that expire after 5 minutes."] },
    ],
  },
];
