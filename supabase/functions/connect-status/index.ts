// Re-checks the seller's Stripe capability and stores payouts_enabled.
import { admin, handler, json, requireUser } from "../_shared/http.ts";
import { transfersActive } from "../_shared/stripe.ts";

Deno.serve(handler(async (req) => {
  const user = await requireUser(req);
  const db = admin();
  const { data: shop } = await db.from("shops").select("id").eq("owner_id", user.id).maybeSingle();
  if (!shop) return json(req, { connected: false, payouts_enabled: false });
  const { data: billing } = await db.from("shop_billing").select("stripe_account_id").eq("shop_id", shop.id).maybeSingle();
  if (!billing?.stripe_account_id) return json(req, { connected: false, payouts_enabled: false });

  const active = await transfersActive(billing.stripe_account_id);
  await db.from("shops").update({ payouts_enabled: active }).eq("id", shop.id);
  return json(req, { connected: true, payouts_enabled: active });
}));
