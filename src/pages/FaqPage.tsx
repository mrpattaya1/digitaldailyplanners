import { Seo, faqLd } from "@/components/layout/Seo";
import { Faq } from "@/components/Faq";
import { BUYER_FAQ, SELLER_FAQ } from "@/data/faq";

export default function FaqPage() {
  return (
    <div className="container max-w-3xl py-12">
      <Seo title="FAQ — Buying & Selling Digital Planners" description="Answers about downloading, app compatibility, refunds, seller fees, payouts and file security." path="/faq" jsonLd={faqLd([...BUYER_FAQ, ...SELLER_FAQ])} />
      <h1 className="mb-8 text-4xl font-semibold">Frequently asked questions</h1>
      <h2 className="mb-4 text-2xl font-semibold">For buyers</h2>
      <Faq items={BUYER_FAQ} />
      <h2 className="mb-4 mt-12 text-2xl font-semibold">For sellers</h2>
      <Faq items={SELLER_FAQ} />
    </div>
  );
}
