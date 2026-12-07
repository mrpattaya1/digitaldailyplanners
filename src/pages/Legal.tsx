import { Seo } from "@/components/layout/Seo";

// TEMPLATE TEXT: have a qualified attorney review before launch.
const TERMS = [
  ["Overview", "Digital Daily Planners (“we”, “us”) operates DigitalDailyPlanners.com, a marketplace where independent sellers offer digital products to buyers. By using the site you agree to these terms."],
  ["Accounts", "You're responsible for your account and for keeping your password secure. You must be at least 18, or the age of majority where you live, to sell."],
  ["Buying", "Digital products are licensed for personal use unless the listing states otherwise. Because downloads can't be returned, sales are final except where a file is defective or not as described, or where the law requires otherwise."],
  ["Selling", "Sellers must own or have the rights to everything they upload. Sellers pay the platform fee for their plan plus card processing on each paid sale. Payouts are made by Stripe to the seller's connected account. Prohibited items include infringing, illegal, deceptive or malicious content."],
  ["Subscriptions", "Paid seller plans renew monthly until cancelled. You can cancel any time from the billing portal; access continues until the end of the paid period."],
  ["Content removal", "We may remove listings or suspend accounts that violate these terms or the law, including in response to valid intellectual-property notices."],
  ["Liability", "The service is provided “as is”. To the extent permitted by law, our liability is limited to the fees you paid us in the 12 months before a claim."],
  ["Contact", "Questions: support@digitaldailyplanners.com"],
];
const PRIVACY = [
  ["What we collect", "Account details (email, name), shop details you publish, purchase records, and basic technical data needed to run and secure the site."],
  ["Payments", "Payments are processed by Stripe. We never receive or store full card numbers. Sellers provide identity and bank details directly to Stripe."],
  ["How we use data", "To provide the marketplace, deliver your downloads, process payouts, prevent fraud, and send essential account emails. We don't sell your personal information."],
  ["Sharing", "With service providers that run the site (Supabase for hosting and database, Stripe for payments) and, for purchases, the seller's shop name with your order. Sellers can see order totals but not your payment details."],
  ["Cookies", "We use only essential storage for sign-in sessions and preferences such as dark mode. We don't use advertising cookies."],
  ["Your rights", "You can access, correct, export or delete your data by contacting support@digitaldailyplanners.com. Depending on where you live, you may have additional rights under GDPR or CCPA."],
  ["Security", "Data is encrypted in transit (HTTPS) and at rest. Database access is restricted with row-level security, and downloads use expiring signed links."],
];

export function Terms() {
  return <LegalPage title="Terms of Service" path="/terms" items={TERMS} />;
}
export function Privacy() {
  return <LegalPage title="Privacy Policy" path="/privacy" items={PRIVACY} />;
}

function LegalPage({ title, path, items }: { title: string; path: string; items: string[][] }) {
  return (
    <div className="container max-w-3xl py-12">
      <Seo title={title} description={`${title} for Digital Daily Planners.`} path={path} />
      <h1 className="text-4xl font-semibold">{title}</h1>
      <p className="mt-2 text-sm text-muted-foreground">Last updated December 7, 2026</p>
      <div className="mt-8 space-y-6">
        {items.map(([h, p]) => (
          <section key={h}>
            <h2 className="text-xl font-semibold">{h}</h2>
            <p className="mt-2 leading-relaxed text-muted-foreground">{p}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
