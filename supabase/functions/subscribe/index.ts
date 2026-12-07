// Seller upgrades to Pro or Studio via Stripe Checkout (subscription mode).
import { admin, handler, HttpError, json, readJson, requireUser, returnBase } from "../_shared/http.ts";
import { stripe } from "../_shared/stripe.ts";

Deno.serve(handler(async (req) => {
  const user = await requireUser(req);
  const { plan } = await readJson<{ plan?: string }>(req);
  const price = plan === "pro" ? Deno.env.get("STRIPE_PRICE_PRO") : plan === "studio" ? Deno.env.get("STRIPE_PRICE_STUDIO") : null;
  if (!price) throw new HttpError(400, "Choose the Pro or Studio plan.");

  const db = admin();
  const { data: shop } = await db.from("shops").select("id, name").eq("owner_id", user.id).maybeSingle();
  if (!shop) throw new HttpError(400, "Create your shop first.");
  const { data: billing } = await db.from("shop_billing").select("stripe_customer_id, stripe_subscription_id, subscription_status").eq("shop_id", shop.id).maybeSingle();

  // Existing active subscription → manage it in the billing portal instead.
  if (billing?.stripe_subscription_id && ["active", "trialing", "past_due"].includes(billing.subscription_status ?? "")) {
    const portal = await stripe.billingPortal.sessions.create({ customer: billing.stripe_customer_id!, return_url: `${returnBase(req)}/dashboard/plan` });
    return json(req, { url: portal.url });
  }

  let customer = billing?.stripe_customer_id ?? undefined;
  if (!customer) {
    const c = await stripe.customers.create({ email: user.email, name: shop.name, metadata: { shop_id: shop.id, user_id: user.id } });
    customer = c.id;
    await db.from("shop_billing").upsert({ shop_id: shop.id, stripe_customer_id: customer }, { onConflict: "shop_id" });
  }

  const base = returnBase(req);
  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer,
    line_items: [{ price, quantity: 1 }],
    allow_promotion_codes: true,
    subscription_data: { metadata: { shop_id: shop.id } },
    metadata: { kind: "subscription", shop_id: shop.id },
    success_url: `${base}/dashboard/plan?upgraded=1`,
    cancel_url: `${base}/dashboard/plan`,
  });
  return json(req, { url: session.url });
}));
