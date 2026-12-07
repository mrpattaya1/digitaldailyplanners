# DigitalDailyPlanners.com

A marketplace where creators upload and sell digital planners, journals, stickers and Notion/Canva templates, and buyers download instantly.

**Stack:** React 18 + Vite + TypeScript + Tailwind (Lovable-compatible) · Supabase (Postgres, Auth, Storage, Edge Functions) · Stripe Checkout, Billing and Connect (Accounts v2).

> **Demo mode:** with no Supabase keys in `.env`, the site runs on sample listings so you can preview the design. Accounts, uploads and checkout turn on once you complete the setup below.

---

## Features

| Buyers | Sellers |
| --- | --- |
| Etsy-style search with planner filters (app, dated/undated, hyperlinked, price, rating) | Shop page with logo, banner, reviews |
| Product pages with gallery, specs, verified reviews | Listing editor: photos, specs, tags, draft/publish/archive |
| Stripe Checkout (cards, Apple Pay, Google Pay) | Uploads: PDF, PNG, JPG, WEBP, ZIP, `.goodnotes`, `.nbn`, `.nsbx` + Notion/Canva links |
| Library with secure, expiring downloads | Stripe Connect payouts (Express dashboard) |
| Favorites, dark mode, mobile-first | Tiered plans + sales dashboard |

### Seller plans

| Plan | Price | Platform fee | Listings | Max file |
| --- | --- | --- | --- | --- |
| Starter | $0 | 10% | 10 | 100 MB |
| Pro | $12/mo | 5% | 100 | 500 MB |
| Studio | $29/mo | 0% | Unlimited | 2 GB |

Card processing (2.9% + 30¢) is added to the platform fee on every paid sale, because on a marketplace the platform pays Stripe's fees. Change the plans in `supabase/migrations/…_initial_schema.sql` (the `plans` insert), in `src/data/demo.ts`, and in your Stripe prices.

---

## Setup (about 30 minutes)

### 1. Supabase
1. Create a project at [supabase.com](https://supabase.com).
2. Install the CLI, then link and push the database:
   ```bash
   npx supabase login
   npx supabase link --project-ref YOUR_PROJECT_REF
   npx supabase db push          # creates tables, security policies, storage buckets
   ```
3. **Auth → URL configuration:** set Site URL to `https://digitaldailyplanners.com` and add `http://localhost:8080` (plus your Lovable preview URL) to Redirect URLs.
4. **Auth → Providers → Email:** keep “Confirm email” on. Under **Auth → Security**, turn on leaked-password protection.

### 2. Stripe
1. In the Stripe Dashboard, enable **Connect** (platform type: marketplace) and complete the platform profile.
2. Create two **recurring prices**: Pro at $12/month and Studio at $29/month. Copy their `price_…` IDs.
3. Turn on the **Customer portal** (Settings → Billing → Customer portal).
4. Add a **webhook endpoint**: `https://YOUR_PROJECT_REF.supabase.co/functions/v1/stripe-webhook` with these events:
   `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.expired`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`, `charge.refunded`.

### 3. Edge Function secrets and deploy
```bash
npx supabase secrets set \
  STRIPE_SECRET_KEY=sk_live_or_test_... \
  STRIPE_WEBHOOK_SECRET=whsec_... \
  STRIPE_PRICE_PRO=price_... \
  STRIPE_PRICE_STUDIO=price_... \
  SITE_URL=https://digitaldailyplanners.com \
  ALLOWED_ORIGINS=http://localhost:8080
npx supabase functions deploy
```
(`SUPABASE_URL`, `SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` are provided to functions automatically.)

### 4. Front end
```bash
cp .env.example .env      # fill in VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY
npm install
npm run dev               # http://localhost:8080
npm run build             # production build + sitemap.xml
```

### 5. Hosting
- **Vercel** (recommended): import the GitHub repo and add the three `VITE_` env vars. `vercel.json` already includes SPA routing and security headers (CSP, HSTS and others).
- **Netlify / Cloudflare Pages:** `public/_headers` and `public/_redirects` are included.
- **Lovable:** Lovable can't import an existing repo directly. Create a blank Lovable project, connect it to GitHub, then copy this code into that repository (or use the community *Lovable Git Import* tool, which supports React + Vite + Tailwind projects). Add the Supabase env vars in Lovable's settings. Lovable pre-renders pages for crawlers.

Point `digitaldailyplanners.com` DNS to your host and you're live. Test the whole flow in Stripe **test mode** first (card `4242 4242 4242 4242`).

---

## Security

- **Row Level Security on every table.** Clients can only read published listings and their own data. Orders, plan changes and Stripe IDs are written only by Edge Functions using the service role.
- **Tamper-proof columns.** Triggers block clients from changing plan, payout status, sales or rating counters, even on their own rows.
- **Plan limits enforced in the database.** Listing caps can't be bypassed from the browser.
- **Private deliverables.** The `product-files` bucket is private, with an extension allowlist enforced by storage policy. Buyers get 5-minute signed URLs only after a paid order is verified server-side.
- **Verified reviews.** Only buyers with a paid order can review, and the reviewer's identity is set server-side.
- **Payments.** Stripe Checkout (PCI-compliant; card data never touches this app), webhook signature verification, event idempotency, Checkout idempotency keys, and destination charges with the fee set server-side.
- **Auth.** PKCE flow, email confirmation, a strong password policy and open-redirect-safe `next` parameters.
- **Edge Functions.** Strict CORS allowlist, JWT required (except the signed webhook), input validation, request size limits and generic error messages.
- **Browser.** CSP, HSTS, `X-Frame-Options: DENY`, `nosniff`, a strict Referrer-Policy and a locked-down Permissions-Policy. No inline scripts, and JSON-LD is escaped.

Security tests: `supabase/tests/01_security_test.sql` (19 checks, all passing) can be run against a local Postgres with `00_local_supabase_stubs.sql`.

Before launch: have a lawyer review `src/pages/Legal.tsx` (template text), and consider adding rate limiting (for example Cloudflare) and file malware scanning for uploads.

---

## SEO & GEO

- Per-page titles, descriptions, canonical URLs, Open Graph and Twitter cards (`src/components/layout/Seo.tsx`)
- JSON-LD: `WebSite` + `SearchAction`, `Organization`, `Product` with `Offer`/`AggregateRating`/`Review`, `Store`, `CollectionPage`, `BreadcrumbList`, `FAQPage` and `Article`
- Keyword landing pages for each category (`/c/...`), plus guides written answer-first so AI search can quote them
- `robots.txt` (AI crawlers allowed), `llms.txt`, and an auto-generated `sitemap.xml` that includes every published listing and shop at build time
- Semantic HTML, accessible labels, fast code-split bundles and self-hosted fonts

## Project structure
```
src/
  pages/            Home, Search, Listing, Shop, Sell/Pricing, Auth, Library, Favorites, Guides, FAQ, Legal
  pages/dashboard/  Seller: Overview, Listings, ListingEditor, Payouts, Plan, ShopSettings
  components/       Layout, SEO, product cards, generated planner covers, UI kit
  lib/api.ts        All data access (Supabase or demo data)
  data/             Categories, FAQs, guides, demo data
supabase/
  migrations/       Schema, RLS, storage policies, payment functions
  functions/        checkout, subscribe, billing-portal, connect-*, downloads, stripe-webhook
  tests/            SQL security tests
```
