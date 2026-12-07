// Creates (once) the seller's Stripe recipient account and returns an onboarding link.
import { admin, handler, HttpError, json, requireUser, returnBase } from "../_shared/http.ts";
import { createOnboardingLink, createRecipientAccount } from "../_shared/stripe.ts";

Deno.serve(handler(async (req) => {
  const user = await requireUser(req);
  const db = admin();
  const { data: shop } = await db.from("shops").select("id, name").eq("owner_id", user.id).maybeSingle();
  if (!shop) throw new HttpError(400, "Create your shop first.");

  const { data: billing } = await db.from("shop_billing").select("stripe_account_id").eq("shop_id", shop.id).maybeSingle();
  let accountId = billing?.stripe_account_id as string | undefined;
  if (!accountId) {
    const account = await createRecipientAccount(user.email!, shop.name);
    accountId = account.id;
    const { error } = await db.from("shop_billing").upsert({ shop_id: shop.id, stripe_account_id: accountId }, { onConflict: "shop_id" });
    if (error) throw error;
  }

  const base = returnBase(req);
  const link = await createOnboardingLink(accountId, `${base}/dashboard/payouts?refresh=1`, `${base}/dashboard/payouts?return=1`);
  return json(req, { url: link.url });
}));
