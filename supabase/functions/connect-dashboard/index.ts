// One-time login link to the seller's Stripe Express dashboard (payouts, tax forms).
import { admin, handler, HttpError, json, requireUser } from "../_shared/http.ts";
import { stripe } from "../_shared/stripe.ts";

Deno.serve(handler(async (req) => {
  const user = await requireUser(req);
  const db = admin();
  const { data: shop } = await db.from("shops").select("id").eq("owner_id", user.id).maybeSingle();
  const { data: billing } = shop
    ? await db.from("shop_billing").select("stripe_account_id").eq("shop_id", shop.id).maybeSingle()
    : { data: null };
  if (!billing?.stripe_account_id) throw new HttpError(400, "Connect Stripe first.");
  const link = await stripe.accounts.createLoginLink(billing.stripe_account_id);
  return json(req, { url: link.url });
}));
