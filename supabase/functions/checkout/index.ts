// Buyer checkout: Stripe Checkout destination charge. The seller receives the
// sale minus the platform fee for their plan; the platform keeps the fee.
import { admin, assertUuid, handler, HttpError, json, readJson, requireUser, returnBase } from "../_shared/http.ts";
import { platformFeeCents, stripe, transfersActive } from "../_shared/stripe.ts";

Deno.serve(handler(async (req) => {
  const user = await requireUser(req);
  const { product_id } = await readJson<{ product_id?: string }>(req);
  const productId = assertUuid(product_id, "product");
  const db = admin();

  const { data: p } = await db
    .from("products")
    .select("id, slug, title, price_cents, currency, status, cover_url, shop_id, shops!inner(id, owner_id, name, plan_id, payouts_enabled, is_official, plans!inner(commission_bps))")
    .eq("id", productId)
    .maybeSingle();
  // deno-lint-ignore no-explicit-any
  const product = p as any;
  if (!product || product.status !== "published") throw new HttpError(404, "This listing isn't available.");
  if (product.shops.owner_id === user.id) throw new HttpError(400, "You can't buy your own listing.");

  const { data: owned } = await db.from("orders").select("id").eq("buyer_id", user.id).eq("product_id", productId).eq("status", "paid").maybeSingle();
  if (owned) return json(req, { already_owned: true, redirect: "/library" });

  // Free downloads: no payment needed.
  if (product.price_cents === 0) {
    const { data: order, error } = await db.from("orders").insert({
      buyer_id: user.id, product_id: productId, shop_id: product.shop_id, amount_cents: 0,
      platform_fee_cents: 0, product_title: product.title, status: "pending",
    }).select("id").single();
    if (error) throw error;
    await db.rpc("mark_order_paid", { p_order: order.id, p_payment_intent: null });
    return json(req, { free: true, redirect: "/library" });
  }

  // Originals (the platform's own store) are charged directly to the platform account.
  // Marketplace products use a destination charge: the seller is paid, the platform keeps its fee.
  const official = product.shops.is_official === true;
  let destination: string | null = null;
  if (!official) {
    const { data: billing } = await db.from("shop_billing").select("stripe_account_id").eq("shop_id", product.shop_id).maybeSingle();
    if (!billing?.stripe_account_id || !(await transfersActive(billing.stripe_account_id))) {
      throw new HttpError(409, "This seller hasn't finished setting up payouts yet. Please check back soon.");
    }
    destination = billing.stripe_account_id;
  }

  const fee = official ? product.price_cents : platformFeeCents(product.price_cents, product.shops.plans.commission_bps);
  const { data: order, error } = await db.from("orders").insert({
    buyer_id: user.id, product_id: productId, shop_id: product.shop_id, amount_cents: product.price_cents,
    platform_fee_cents: fee, currency: product.currency, product_title: product.title, status: "pending",
  }).select("id").single();
  if (error) throw error;

  const base = returnBase(req);
  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    customer_email: user.email,
    client_reference_id: order.id,
    line_items: [{
      quantity: 1,
      price_data: {
        currency: product.currency,
        unit_amount: product.price_cents,
        product_data: {
          name: product.title.slice(0, 250),
          description: official ? "Digital download · Digital Daily Planners Originals" : `Digital download from ${product.shops.name}`,
          ...(product.cover_url ? { images: [product.cover_url] } : {}),
        },
      },
    }],
    payment_intent_data: destination
      ? { application_fee_amount: fee, transfer_data: { destination }, metadata: { order_id: order.id } }
      : { metadata: { order_id: order.id } },
    metadata: { kind: "purchase", order_id: order.id },
    success_url: `${base}/library?order=${order.id}`,
    cancel_url: `${base}/listing/${product.slug}`,
    expires_at: Math.floor(Date.now() / 1000) + 60 * 60,
  }, { idempotencyKey: `checkout-${order.id}` });

  await db.from("orders").update({ stripe_checkout_session_id: session.id }).eq("id", order.id);
  return json(req, { url: session.url });
}));
