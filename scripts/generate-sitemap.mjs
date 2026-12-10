// Builds dist/sitemap.xml after `vite build`.
// Includes static pages, categories and guides, plus every published listing
// and shop when VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY are set.
import { readFileSync, writeFileSync, existsSync } from "node:fs";

const SITE = (process.env.VITE_SITE_URL || "https://digitaldailyplanners.com").replace(/\/$/, "");
const today = new Date().toISOString().slice(0, 10);

const catalog = readFileSync(new URL("../src/data/catalog.ts", import.meta.url), "utf8");
const categories = [...catalog.matchAll(/slug: "([a-z0-9-]+)"/g)].map((m) => m[1]);
const guides = [...readFileSync(new URL("../src/data/guides.ts", import.meta.url), "utf8").matchAll(/slug: "([a-z0-9-]+)"/g)].map((m) => m[1]);

const urls = [
  { loc: "/", priority: "1.0", changefreq: "daily" },
  { loc: "/originals", priority: "1.0", changefreq: "daily" },
  { loc: "/sell", priority: "0.9", changefreq: "weekly" },
  { loc: "/pricing", priority: "0.8", changefreq: "monthly" },
  { loc: "/search", priority: "0.7", changefreq: "daily" },
  { loc: "/faq", priority: "0.6", changefreq: "monthly" },
  { loc: "/guides", priority: "0.6", changefreq: "monthly" },
  { loc: "/terms", priority: "0.2", changefreq: "yearly" },
  { loc: "/privacy", priority: "0.2", changefreq: "yearly" },
  ...categories.map((c) => ({ loc: `/c/${c}`, priority: "0.9", changefreq: "daily" })),
  ...guides.map((g) => ({ loc: `/guides/${g}`, priority: "0.7", changefreq: "monthly" })),
];

async function fromDb() {
  const url = process.env.VITE_SUPABASE_URL || "https://brxjlvqezodcvrvdmner.supabase.co";
  const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_ANON_KEY || "sb_publishable_mYQSs3-BSs2aLP227eCJag_WdsIX0Lp";
  if (!url || !key) return [];
  const headers = { apikey: key, Authorization: `Bearer ${key}` };
  const out = [];
  try {
    for (let from = 0; ; from += 1000) {
      const r = await fetch(`${url}/rest/v1/products?select=slug,updated_at&status=eq.published&order=published_at.desc`, { headers: { ...headers, Range: `${from}-${from + 999}` } });
      const rows = r.ok ? await r.json() : [];
      rows.forEach((p) => out.push({ loc: `/listing/${p.slug}`, lastmod: p.updated_at?.slice(0, 10), priority: "0.8", changefreq: "weekly" }));
      if (rows.length < 1000) break;
    }
    const s = await fetch(`${url}/rest/v1/shops?select=slug,updated_at`, { headers });
    if (s.ok) (await s.json()).forEach((x) => out.push({ loc: `/shop/${x.slug}`, lastmod: x.updated_at?.slice(0, 10), priority: "0.6", changefreq: "weekly" }));
  } catch (e) {
    console.warn("sitemap: could not load listings —", e.message);
  }
  return out;
}

const all = [...urls, ...(await fromDb())];
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${all.map((u) => `  <url><loc>${esc(SITE + u.loc)}</loc><lastmod>${u.lastmod || today}</lastmod><changefreq>${u.changefreq}</changefreq><priority>${u.priority}</priority></url>`).join("\n")}
</urlset>
`;
if (existsSync(new URL("../dist", import.meta.url))) {
  writeFileSync(new URL("../dist/sitemap.xml", import.meta.url), xml);
  console.log(`sitemap.xml: ${all.length} URLs`);
}
