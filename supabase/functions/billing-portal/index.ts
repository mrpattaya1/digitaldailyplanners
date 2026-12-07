import { admin, handler, HttpError, json, requireUser, returnBase } from "../_shared/http.ts";
import { stripe } from "../_shared/stripe.ts";

Deno.serve(handler(async (req) => {
  const user = await requireUser(req);
  const db = admin();
  const { data: shop } = await db.from("shops").select("id").eq("owner_id", user.id).maybeSingle();
  const { data: billing } = shop
    ? await db.from("shop_billing").select("stripe_customer_id").eq("shop_id", shop.id).maybeSingle()
    : { data: null };
  if (!billing?.stripe_customer_id) throw new HttpError(400, "No billing account yet.");
  const portal = await stripe.billingPortal.sessions.create({ customer: billing.stripe_customer_id, return_url: `${returnBase(req)}/dashboard/plan` });
  return json(req, { url: portal.url });
}));
