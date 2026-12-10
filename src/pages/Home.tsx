import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, BadgeCheck, Download, Lock, Sparkles, Store } from "lucide-react";
import { Seo, faqLd } from "@/components/layout/Seo";
import { ProductGrid } from "@/components/product/ProductCard";
import { PlannerCover } from "@/components/product/PlannerCover";
import { Button } from "@/components/ui/button";
import { Stars } from "@/components/ui/misc";
import { CATEGORIES } from "@/data/catalog";
import { BUYER_FAQ } from "@/data/faq";
import { getFeaturedShops, searchProducts } from "@/lib/api";
import { SITE_URL } from "@/lib/utils";
import { Faq } from "@/components/Faq";

const ORG_LD = [
  {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Digital Daily Planners",
    url: SITE_URL,
    potentialAction: { "@type": "SearchAction", target: `${SITE_URL}/search?q={search_term_string}`, "query-input": "required name=search_term_string" },
  },
  {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Digital Daily Planners",
    url: SITE_URL,
    logo: `${SITE_URL}/favicon.svg`,
    description: "Digital Daily Planners designs hyperlinked digital planners, journals and stickers (the Originals collection) and runs a marketplace where independent creators sell their own digital planners.",
  },
  faqLd(BUYER_FAQ),
];

export default function Home() {
  const originals = useQuery({ queryKey: ["home", "originals"], queryFn: () => searchProducts({ seller: "originals", sort: "bestselling", limit: 8 }) });
  const trending = useQuery({ queryKey: ["home", "trending"], queryFn: () => searchProducts({ seller: "creators", sort: "bestselling", limit: 8 }) });
  const heroCovers = (originals.data?.items ?? []).filter((p) => p.cover_url).slice(0, 4);
  const fresh = useQuery({ queryKey: ["home", "new2027"], queryFn: () => searchProducts({ q: "2027", sort: "rating", limit: 4 }) });
  const shops = useQuery({ queryKey: ["home", "shops"], queryFn: getFeaturedShops });

  return (
    <>
      <Seo
        title="Digital Planners for GoodNotes, Notability & iPad | Digital Daily Planners"
        description="Hyperlinked 2027 digital planners, budget planners, journals and stickers. Shop our Originals or discover independent creators. Instant download. Designers can sell their own planners too."
        path="/"
        jsonLd={ORG_LD}
      />

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="paper absolute inset-0 opacity-60" aria-hidden />
        <div className="container relative grid items-center gap-10 py-10 md:grid-cols-[1.05fr_1fr] md:py-16">
          <div className="animate-fade-up space-y-6">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-xs font-bold uppercase tracking-wider text-accent-foreground">
              <Sparkles className="h-3.5 w-3.5" /> Digital planners · 2027 collection
            </span>
            <h1 className="text-[2.6rem] font-semibold leading-[1.05] sm:text-6xl">
              Plan beautifully. <br />
              <em className="font-normal text-primary">Write by hand,</em> on your tablet.
            </h1>
            <p className="max-w-lg text-lg text-muted-foreground">
              Hyperlinked digital planners, journals and stickers for GoodNotes, Notability and Samsung Notes. Shop our own Originals or discover planners from independent creators.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button asChild size="lg"><Link to="/originals">Shop Originals <ArrowRight /></Link></Button>
              <Button asChild size="lg" variant="outline"><Link to="/search?by=creators">Browse creators</Link></Button>
            </div>
            <ul className="flex flex-wrap gap-x-6 gap-y-2 pt-2 text-sm text-muted-foreground">
              <li className="flex items-center gap-1.5"><Download className="h-4 w-4 text-secondary" /> Instant download</li>
              <li className="flex items-center gap-1.5"><Lock className="h-4 w-4 text-secondary" /> Secure Stripe checkout</li>
              <li className="flex items-center gap-1.5"><BadgeCheck className="h-4 w-4 text-secondary" /> Verified-buyer reviews</li>
            </ul>
          </div>
          <div className="relative mx-auto grid w-full max-w-md grid-cols-2 gap-4 md:max-w-none" aria-hidden>
            {heroCovers.length === 4
              ? heroCovers.map((p, i) => (
                  <Link key={p.id} to={`/listing/${p.slug}`} tabIndex={-1} className={`overflow-hidden rounded-3xl shadow-lg ring-1 ring-black/5 ${i % 2 ? "translate-y-8" : ""}`}>
                    <img src={p.cover_url!} alt="" className="aspect-square w-full object-cover" width={400} height={400} />
                  </Link>
                ))
              : ["hero-a", "hero-b", "hero-c", "hero-d"].map((s, i) => (
                  <div key={s} className={`overflow-hidden rounded-3xl shadow-lg ring-1 ring-black/5 ${i % 2 ? "translate-y-8" : ""}`}>
                    <PlannerCover seed={s} title={["Daily Planner", "Budget Planner", "Sticker Book", "Wellness Journal"][i]} year={i === 0 ? 2027 : null} category={i === 2 ? "stickers" : undefined} className="aspect-square w-full" />
                  </div>
                ))}
          </div>
        </div>
      </section>

      {/* Category circles */}
      <section className="container py-8" aria-labelledby="cat-h">
        <h2 id="cat-h" className="sr-only">Shop by category</h2>
        <div className="scrollbar-none -mx-4 flex gap-4 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-6 md:px-0 lg:grid-cols-12 lg:gap-3">
          {CATEGORIES.map((c) => (
            <Link key={c.slug} to={`/c/${c.slug}`} className="group flex w-24 shrink-0 flex-col items-center gap-2 text-center md:w-auto">
              <span className="grid aspect-square w-20 place-items-center rounded-full bg-muted text-3xl transition group-hover:-translate-y-0.5 group-hover:bg-accent group-hover:shadow-md lg:w-full">{c.emoji}</span>
              <span className="text-xs font-semibold leading-tight">{c.name}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Originals — the platform's own collection */}
      {(originals.isLoading || (originals.data?.items.length ?? 0) > 0) && (
        <section className="container py-10" aria-labelledby="orig-h">
          <div className="mb-6 flex items-end justify-between gap-4">
            <div>
              <p className="mb-1 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-primary"><BadgeCheck className="h-4 w-4" /> Official collection</p>
              <h2 id="orig-h" className="text-3xl font-semibold">Digital Daily Planners Originals</h2>
              <p className="text-muted-foreground">Designed in-house, hyperlinked page by page and tested in the apps you use.</p>
            </div>
            <Link to="/originals" className="hidden shrink-0 text-sm font-semibold underline-offset-4 hover:underline sm:block">See all Originals</Link>
          </div>
          <ProductGrid products={originals.data?.items ?? []} loading={originals.isLoading} />
        </section>
      )}

      {/* Two ways to shop */}
      <section className="container py-6" aria-label="Two ways to shop">
        <div className="grid gap-4 md:grid-cols-2">
          <Link to="/originals" className="group rounded-[1.75rem] bg-foreground p-7 text-background transition hover:-translate-y-0.5">
            <BadgeCheck className="h-7 w-7 text-primary" />
            <h3 className="mt-3 text-2xl font-semibold">Our Originals</h3>
            <p className="mt-1 opacity-80">Complete, carefully tested planners from the Digital Daily Planners studio.</p>
            <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold">Shop Originals <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" /></span>
          </Link>
          <Link to="/search?by=creators" className="group rounded-[1.75rem] border-2 bg-card p-7 transition hover:-translate-y-0.5">
            <Store className="h-7 w-7 text-primary" />
            <h3 className="mt-3 text-2xl font-semibold">Independent creators</h3>
            <p className="mt-1 text-muted-foreground">Unique styles and niche planners from designers who sell on our marketplace.</p>
            <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold">Browse creators <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" /></span>
          </Link>
        </div>
      </section>

      {/* Creator products — or a launch invitation while the marketplace is empty */}
      {!trending.isLoading && !trending.data?.items.length ? (
        <section className="container py-10">
          <div className="rounded-[2rem] border-2 border-dashed p-8 text-center md:p-12">
            <p className="text-sm font-bold uppercase tracking-widest text-primary">Creator marketplace · now open</p>
            <h2 className="mt-3 text-3xl font-semibold md:text-4xl">Be one of our first creators</h2>
            <p className="mx-auto mt-3 max-w-xl text-muted-foreground">
              We're opening the doors. Open your shop free today, list your planners, and get featured as a founding creator.
            </p>
            <Button asChild size="lg" className="mt-6"><Link to="/sell">Open your shop <ArrowRight /></Link></Button>
          </div>
        </section>
      ) : (
      <section className="container py-10" aria-labelledby="trend-h">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <h2 id="trend-h" className="text-3xl font-semibold">From independent creators</h2>
            <p className="text-muted-foreground">Popular planners from designers on our marketplace.</p>
          </div>
          <Link to="/search?by=creators&sort=bestselling" className="hidden shrink-0 text-sm font-semibold underline-offset-4 hover:underline sm:block">See all</Link>
        </div>
        <ProductGrid products={trending.data?.items ?? []} loading={trending.isLoading} />
      </section>
      )}

      {/* 2027 editorial band */}
      {(fresh.isLoading || (fresh.data?.items.length ?? 0) > 0) && (
      <section className="container py-10">
        <div className="grid gap-8 overflow-hidden rounded-[2rem] bg-sage p-6 md:grid-cols-[1fr_2fr] md:p-10">
          <div className="flex flex-col justify-center gap-4">
            <h2 className="text-3xl font-semibold md:text-4xl">Get a head start on 2027</h2>
            <p className="text-foreground/80">Dated, hyperlinked planners with Monday and Sunday starts. Import, tap and start planning in minutes.</p>
            <Button asChild variant="dark" className="w-fit"><Link to="/search?q=2027">Shop 2027 planners</Link></Button>
          </div>
          <ProductGrid products={fresh.data?.items ?? []} loading={fresh.isLoading} />
        </div>
      </section>
      )}

      {/* Featured shops */}
      {(shops.data?.length ?? 0) > 0 && (
      <section className="container py-10" aria-labelledby="shops-h">
        <h2 id="shops-h" className="mb-6 text-3xl font-semibold">Shops we love</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(shops.data ?? []).slice(0, 6).map((s) => (
            <Link key={s.id} to={`/shop/${s.slug}`} className="group flex items-center gap-4 rounded-2xl border bg-card p-4 transition hover:-translate-y-0.5 hover:shadow-lg">
              <div className="h-16 w-16 shrink-0 overflow-hidden rounded-2xl">
                {s.logo_url ? <img src={s.logo_url} alt="" className="h-full w-full object-cover" /> : <PlannerCover seed={s.id} title={s.name} className="h-full w-full" />}
              </div>
              <div className="min-w-0">
                <h3 className="truncate font-sans text-base font-bold tracking-normal">{s.name}</h3>
                <p className="truncate text-sm text-muted-foreground">{s.tagline}</p>
                <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                  <Stars value={s.rating_avg} size={11} /> {s.sales_count.toLocaleString()} sales
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>
      )}

      {/* How it works */}
      <section className="container py-12" aria-labelledby="how-h">
        <h2 id="how-h" className="mb-8 text-center text-3xl font-semibold">How digital planning works</h2>
        <ol className="grid gap-6 md:grid-cols-3">
          {[
            ["Pick your planner", "Filter by app, layout, dated or undated, and week start. Every listing shows exactly which apps it works with."],
            ["Download instantly", "Check out securely with Stripe. Your files appear in your Library right away, ready to download any time."],
            ["Import & write", "Open the PDF in GoodNotes, Notability or Samsung Notes. Tap the hyperlinked tabs and start writing with your stylus."],
          ].map(([t, d], i) => (
            <li key={t} className="rounded-3xl border bg-card p-6">
              <span className="font-display text-5xl font-semibold text-primary/80">{i + 1}</span>
              <h3 className="mt-3 text-xl font-semibold">{t}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{d}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Seller CTA */}
      <section className="container py-10">
        <div className="relative overflow-hidden rounded-[2rem] bg-foreground p-8 text-background md:p-14">
          <div className="max-w-2xl space-y-4">
            <p className="text-sm font-bold uppercase tracking-widest text-primary">For creators</p>
            <h2 className="text-4xl font-semibold md:text-5xl">Sell your digital planners. Keep up to 100%.</h2>
            <p className="text-lg opacity-80">Upload PDFs, sticker packs and template links, then get paid automatically through Stripe. Start free; upgrade when you grow.</p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Button asChild size="lg"><Link to="/sell">Open your shop <ArrowRight /></Link></Button>
              <Button asChild size="lg" variant="ghost" className="text-background hover:bg-background/10"><Link to="/pricing">See pricing</Link></Button>
            </div>
          </div>
        </div>
      </section>

      <section className="container max-w-3xl py-12" aria-labelledby="faq-h">
        <h2 id="faq-h" className="mb-6 text-center text-3xl font-semibold">Questions, answered</h2>
        <Faq items={BUYER_FAQ} />
      </section>
    </>
  );
}
