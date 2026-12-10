import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { BadgeCheck, Link2, PenLine, ShieldCheck } from "lucide-react";
import { Seo, breadcrumbLd, faqLd } from "@/components/layout/Seo";
import { ProductGrid } from "@/components/product/ProductCard";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/misc";
import { Faq } from "@/components/Faq";
import { ORIGINALS_NAME } from "@/components/OriginalsBadge";
import { searchProducts } from "@/lib/api";
import { SITE_URL } from "@/lib/utils";

const FAQ = [
  { q: "What are Digital Daily Planners Originals?",
    a: "Originals are digital planners, journals and sticker packs designed and sold by Digital Daily Planners itself. Every Original is fully hyperlinked where it makes sense, tested in GoodNotes and Notability, and supported by our team." },
  { q: "How are Originals different from creator products?",
    a: "Originals are made by us. Creator products are made by independent designers who sell on our marketplace. Both are instant downloads with secure checkout, so you can choose whichever style suits you." },
  { q: "Which apps do Originals work with?",
    a: "Planner PDFs work in GoodNotes, Notability, Noteshelf, Samsung Notes, Xodo and Zinnia. Notebooks and journals also work on e-ink tablets like reMarkable, Kindle Scribe and Boox. Stickers are transparent PNG files." },
];

export default function Originals() {
  const { data, isLoading } = useQuery({ queryKey: ["originals"], queryFn: () => searchProducts({ seller: "originals", sort: "bestselling", limit: 60 }) });
  const items = data?.items ?? [];
  return (
    <>
      <Seo
        title={`${ORIGINALS_NAME} — Hyperlinked Digital Planners, Journals & Stickers`}
        description="Shop Digital Daily Planners Originals: hyperlinked 2027 digital planners, budget planners, journals, student planners and sticker packs designed and tested by our team for GoodNotes, Notability and Samsung Notes."
        path="/originals"
        jsonLd={[
          {
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            name: ORIGINALS_NAME,
            url: `${SITE_URL}/originals`,
            about: { "@type": "Brand", name: "Digital Daily Planners" },
            mainEntity: {
              "@type": "ItemList",
              itemListElement: items.slice(0, 30).map((p, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITE_URL}/listing/${p.slug}`, name: p.title })),
            },
          },
          breadcrumbLd([{ name: "Home", path: "/" }, { name: "Originals", path: "/originals" }]),
          faqLd(FAQ),
        ]}
      />
      <section className="border-b bg-foreground text-background">
        <div className="container grid gap-8 py-14 md:grid-cols-[1.4fr_1fr] md:items-end">
          <div className="space-y-4">
            <p className="inline-flex items-center gap-2 text-sm font-bold uppercase tracking-widest text-primary"><BadgeCheck className="h-4 w-4" /> Official collection</p>
            <h1 className="text-4xl font-semibold leading-tight md:text-6xl">{ORIGINALS_NAME}</h1>
            <p className="max-w-xl text-lg opacity-80">
              Our own collection of digital planners, journals and stickers, designed in-house, hyperlinked page by page and tested in the apps you use every day.
            </p>
          </div>
          <ul className="grid gap-3 text-sm">
            {[[Link2, "Every tab, date and arrow is clickable"], [PenLine, "Original designs and writing, never templates resold"], [ShieldCheck, "Supported by the Digital Daily Planners team"]].map(([I, t]) => {
              const Icon = I as typeof Link2;
              return <li key={t as string} className="flex items-center gap-3 rounded-2xl bg-background/10 p-3"><Icon className="h-5 w-5 shrink-0 text-primary" /> {t as string}</li>;
            })}
          </ul>
        </div>
      </section>
      <div className="container py-10">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <p className="text-sm text-muted-foreground" aria-live="polite">{isLoading ? "Loading…" : `${data?.total ?? 0} Originals`}</p>
          <Link to="/search?by=creators" className="text-sm font-semibold underline-offset-4 hover:underline">Browse independent creators instead →</Link>
        </div>
        {!isLoading && items.length === 0 ? (
          <EmptyState title="Originals are on their way">Our first collection is being added. Check back soon.</EmptyState>
        ) : (
          <ProductGrid products={items} loading={isLoading} />
        )}
        <section className="mx-auto mt-16 max-w-3xl" aria-labelledby="ofaq">
          <h2 id="ofaq" className="mb-6 text-center text-3xl font-semibold">About Originals</h2>
          <Faq items={FAQ} />
          <div className="mt-8 text-center"><Button asChild variant="outline"><Link to="/sell">Are you a designer? Sell your planners here</Link></Button></div>
        </section>
      </div>
    </>
  );
}
