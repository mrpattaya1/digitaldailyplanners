import { Link } from "react-router-dom";
import { BarChart3, FileUp, Link2, Lock, ShieldCheck, Store, Wallet } from "lucide-react";
import { Seo, faqLd } from "@/components/layout/Seo";
import { Button } from "@/components/ui/button";
import { Faq } from "@/components/Faq";
import { FeeExample, PricingTable } from "@/components/PricingTable";
import { SELLER_FAQ } from "@/data/faq";

export default function Sell({ pricingOnly = false }: { pricingOnly?: boolean }) {
  return (
    <>
      <Seo
        title={pricingOnly ? "Seller Pricing — Starter, Pro & Studio Plans" : "Sell Digital Planners Online — Start Free"}
        description="Sell digital planners, stickers, Notion and Canva templates. Start free, then cut your platform fee to 0% with Studio. Secure file delivery and automatic Stripe payouts."
        path={pricingOnly ? "/pricing" : "/sell"}
        jsonLd={[
          faqLd(SELLER_FAQ),
          {
            "@context": "https://schema.org",
            "@type": "Product",
            name: "Digital Daily Planners seller plans",
            offers: [
              { "@type": "Offer", name: "Starter", price: "0", priceCurrency: "USD" },
              { "@type": "Offer", name: "Pro", price: "12.00", priceCurrency: "USD" },
              { "@type": "Offer", name: "Studio", price: "29.00", priceCurrency: "USD" },
            ],
          },
        ]}
      />
      {!pricingOnly && (
        <section className="relative overflow-hidden">
          <div className="paper absolute inset-0 opacity-50" aria-hidden />
          <div className="container relative max-w-4xl py-16 text-center md:py-24">
            <p className="mb-4 text-sm font-bold uppercase tracking-widest text-primary">Sell on Digital Daily Planners</p>
            <h1 className="text-4xl font-semibold leading-tight md:text-6xl">Turn your planner designs into a real business</h1>
            <p className="mx-auto mt-5 max-w-2xl text-lg text-muted-foreground">
              Upload your PDFs, sticker packs and template links. We handle the storefront, secure delivery and checkout, and you get paid automatically through Stripe.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Button asChild size="lg"><Link to="/auth?mode=signup&next=/dashboard">Open your shop for free</Link></Button>
              <Button asChild size="lg" variant="outline"><a href="#pricing">Compare plans</a></Button>
            </div>
          </div>
        </section>
      )}

      {!pricingOnly && (
        <section className="container py-12" aria-labelledby="feat-h">
          <h2 id="feat-h" className="sr-only">Seller features</h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[
              [FileUp, "Upload anything planners need", "PDFs, PNG stickers, ZIP bundles and .goodnotes, .nbn or .nsbx files, up to 2 GB each."],
              [Link2, "Notion & Canva links", "Deliver template links that buyers only see after a verified purchase."],
              [Lock, "Files stay private", "Deliverables live in private storage and are sent as download links that expire in 5 minutes."],
              [Wallet, "Automatic payouts", "Stripe Connect sends each sale's earnings to your account. No invoices, no chasing."],
              [Store, "Your own shop page", "A storefront with your logo, banner, reviews and every listing, built to rank on Google."],
              [BarChart3, "Sales dashboard", "Track revenue, orders and your best sellers at a glance."],
            ].map(([Icon, t, d]) => {
              const I = Icon as typeof FileUp;
              return (
                <div key={t as string} className="rounded-3xl border bg-card p-6">
                  <span className="grid h-11 w-11 place-items-center rounded-2xl bg-accent text-accent-foreground"><I className="h-5 w-5" /></span>
                  <h3 className="mt-4 text-lg font-semibold">{t as string}</h3>
                  <p className="mt-1.5 text-sm text-muted-foreground">{d as string}</p>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <section id="pricing" className="container scroll-mt-32 py-12" aria-labelledby="pricing-h">
        <div className="mx-auto mb-12 max-w-2xl text-center">
          {pricingOnly ? <h1 id="pricing-h" className="text-4xl font-semibold md:text-5xl">Simple plans that grow with you</h1> : <h2 id="pricing-h" className="text-4xl font-semibold">Simple plans that grow with you</h2>}
          <p className="mt-3 text-muted-foreground">Start free. Upgrade to lower your fees and unlock more listings. Cancel anytime.</p>
        </div>
        <PricingTable />
        <p className="mt-6 text-center text-xs text-muted-foreground">
          Standard card processing of 2.9% + 30¢ applies to each paid sale on every plan. Prices in USD.
        </p>
        <div className="mx-auto mt-12 max-w-3xl"><FeeExample /></div>
      </section>

      <section className="container py-12">
        <div className="mx-auto flex max-w-3xl items-start gap-4 rounded-3xl bg-sage p-6">
          <ShieldCheck className="mt-1 h-6 w-6 shrink-0 text-secondary" />
          <p className="text-sm leading-relaxed">
            <b>Built with modern security.</b> HTTPS everywhere, row-level database security on every table, private file storage, signed expiring downloads, PCI-compliant payments through Stripe, and webhook signature verification. Card numbers never touch our servers.
          </p>
        </div>
      </section>

      <section className="container max-w-3xl py-12" aria-labelledby="sfaq-h">
        <h2 id="sfaq-h" className="mb-6 text-center text-3xl font-semibold">Seller FAQ</h2>
        <Faq items={SELLER_FAQ} />
      </section>
    </>
  );
}
