// Stripe webhook: the source of truth for payments and subscriptions.
// Configure in Stripe → Developers → Webhooks with these events:
//   checkout.session.completed, checkout.session.async_payment_succeeded,
//   checkout.session.expired, customer.subscription.created,
//   customer.subscription.updated, customer.subscription.deleted, charge.refunded
import type Stripe from "npm:stripe@23.2.0";
import { admin } from "../_shared/http.ts";
import { cryptoProvider, planForPrice, stripe } from "../_shared/stripe.ts";

const db = admin();

async function syncSubscription(sub: Stripe.Subscription) {
  const shopId = sub.metadata?.shop_id;
  if (!shopId) return;
  const live = ["active", "trialing", "past_due"].includes(sub.status);
  const plan = live ? planForPrice(sub.items.data[0]?.price?.id) ?? "free" : "free";
  // deno-lint-ignore no-explicit-any
  const periodEnd = (sub.items.data[0] as any)?.current_period_end ?? (sub as any).current_period_end;
  const { error } = await db.rpc("apply_subscription", {
    p_shop: shopId,
    p_plan: plan,
    p_customer: typeof sub.customer === "string" ? sub.customer : sub.customer.id,
    p_subscription: sub.status === "canceled" ? null : sub.id,
    p_status: sub.status,
    p_period_end: periodEnd ? new Date(periodEnd * 1000).toISOString() : null,
  });
  if (error) throw error;
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const signature = req.headers.get("stripe-signature");
  if (!signature) return new Response("Missing signature", { status: 400 });

  const body = await req.text();
  let event: Stripe.Event;
  try {
    event = await stripe.webhooks.constructEventAsync(body, signature, Deno.env.get("STRIPE_WEBHOOK_SECRET")!, undefined, cryptoProvider);
  } catch (err) {
    console.warn("Bad signature", (err as Error).message);
    return new Response("Invalid signature", { status: 400 });
  }

  // Idempotency: ignore events we've already processed.
  const { error: dupErr } = await db.from("stripe_events").insert({ id: event.id, type: event.type });
  if (dupErr) {
    if (dupErr.code === "23505") return new Response("ok (duplicate)", { status: 200 });
    console.error(dupErr);
    return new Response("db error", { status: 500 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded": {
        const s = event.data.object as Stripe.Checkout.Session;
        if (s.metadata?.kind === "purchase" && s.metadata.order_id && s.payment_status === "paid") {
          const pi = typeof s.payment_intent === "string" ? s.payment_intent : s.payment_intent?.id ?? null;
          const { error } = await db.rpc("mark_order_paid", { p_order: s.metadata.order_id, p_payment_intent: pi });
          if (error) throw error;
        }
        if (s.metadata?.kind === "subscription" && s.subscription) {
          const sub = await stripe.subscriptions.retrieve(typeof s.subscription === "string" ? s.subscription : s.subscription.id);
          await syncSubscription(sub);
        }
        break;
      }
      case "checkout.session.expired": {
        const s = event.data.object as Stripe.Checkout.Session;
        if (s.metadata?.order_id) await db.from("orders").update({ status: "failed" }).eq("id", s.metadata.order_id).eq("status", "pending");
        break;
      }
      case "customer.subscription.created":
      case "customer.subscription.updated":
      case "customer.subscription.deleted":
        await syncSubscription(event.data.object as Stripe.Subscription);
        break;
      case "charge.refunded": {
        const c = event.data.object as Stripe.Charge;
        if (c.refunded && c.payment_intent) {
          const pi = typeof c.payment_intent === "string" ? c.payment_intent : c.payment_intent.id;
          await db.rpc("mark_order_refunded", { p_payment_intent: pi });
        }
        break;
      }
    }
  } catch (err) {
    console.error("Webhook handling failed", event.type, err);
    // Allow Stripe to retry.
    await db.from("stripe_events").delete().eq("id", event.id);
    return new Response("error", { status: 500 });
  }
  return new Response("ok", { status: 200 });
});
