import { Link } from "react-router-dom";
import { LogoMark } from "./Logo";
import { CATEGORIES } from "@/data/catalog";

export function Footer() {
  return (
    <footer className="mt-24 border-t bg-muted/40">
      <div className="container grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <LogoMark />
            <span className="font-display text-xl font-semibold">Digital Daily Planners</span>
          </div>
          <p className="max-w-xs text-sm text-muted-foreground">
            Digital planners, journals and stickers: shop our Originals or discover independent creators. Instant downloads, secure checkout.
          </p>
        </div>
        <FooterCol title="Shop" links={[{ to: "/originals", label: "Our Originals" }, { to: "/search?by=creators", label: "Independent creators" },
          ...CATEGORIES.slice(0, 5).map((c) => ({ to: `/c/${c.slug}`, label: c.name }))]} />
        <FooterCol title="Sell" links={[
          { to: "/sell", label: "Sell your planners" },
          { to: "/pricing", label: "Seller pricing" },
          { to: "/dashboard", label: "Seller dashboard" },
          { to: "/guides/how-to-sell-digital-planners", label: "How to sell planners" },
        ]} />
        <FooterCol title="Help" links={[
          { to: "/guides/how-to-use-a-digital-planner", label: "How to use a digital planner" },
          { to: "/faq", label: "FAQ" },
          { to: "/terms", label: "Terms of service" },
          { to: "/privacy", label: "Privacy policy" },
        ]} />
      </div>
      <div className="border-t">
        <div className="container flex flex-col gap-2 py-6 text-xs text-muted-foreground sm:flex-row sm:justify-between">
          <p>© {new Date().getFullYear()} DigitalDailyPlanners.com. All rights reserved.</p>
          <p>Payments processed securely by Stripe.</p>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, links }: { title: string; links: { to: string; label: string }[] }) {
  return (
    <div>
      <h2 className="mb-3 font-sans text-sm font-bold tracking-normal">{title}</h2>
      <ul className="space-y-2 text-sm">
        {links.map((l) => (
          <li key={l.to}><Link to={l.to} className="text-muted-foreground hover:text-foreground hover:underline">{l.label}</Link></li>
        ))}
      </ul>
    </div>
  );
}
