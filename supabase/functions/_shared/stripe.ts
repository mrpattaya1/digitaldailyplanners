// Stripe helpers. v1 SDK for Checkout/Billing; Accounts v2 via REST (marketplace recipient accounts).
import Stripe from "npm:stripe@23.2.0";

export const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY")!, {
  httpClient: Stripe.createFetchHttpClient(),
});
export const cryptoProvider = Stripe.createSubtleCryptoProvider();

const V2_VERSION = Deno.env.get("STRIPE_V2_API_VERSION") ?? "2026-01-28.clover";

async function v2<T>(method: "GET" | "POST", path: string, body?: unknown): Promise<T> {
  const res = await fetch(`https://api.stripe.com${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${Deno.env.get("STRIPE_SECRET_KEY")}`,
      "Stripe-Version": V2_VERSION,
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  if (!res.ok) {
    console.error("Stripe v2 error", path, data);
    throw new Error(data?.error?.message ?? `Stripe error ${res.status}`);
  }
  return data as T;
}

type V2Account = {
  id: string;
  configuration?: {
    recipient?: { capabilities?: { stripe_balance?: { stripe_transfers?: { status?: string } } } };
  };
};

/** Marketplace recipient account: Express dashboard, platform collects fees and owns losses. */
export function createRecipientAccount(email: string, displayName: string) {
  return v2<V2Account>("POST", "/v2/core/accounts", {
    contact_email: email,
    display_name: displayName,
    dashboard: "express",
    identity: { country: "us" },
    defaults: { responsibilities: { fees_collector: "application", losses_collector: "application" } },
    configuration: { recipient: { capabilities: { stripe_balance: { stripe_transfers: { requested: true } } } } },
    include: ["configuration.recipient", "requirements"],
  });
}

export function createOnboardingLink(account: string, refreshUrl: string, returnUrl: string) {
  return v2<{ url: string }>("POST", "/v2/core/account_links", {
    account,
    use_case: {
      type: "account_onboarding",
      account_onboarding: { configurations: ["recipient"], refresh_url: refreshUrl, return_url: returnUrl },
    },
  });
}

export async function transfersActive(account: string): Promise<boolean> {
  const acct = await v2<V2Account>("GET", `/v2/core/accounts/${encodeURIComponent(account)}?include=configuration.recipient`);
  return acct.configuration?.recipient?.capabilities?.stripe_balance?.stripe_transfers?.status === "active";
}

/**
 * Platform fee = tier commission + estimated card processing (2.9% + 30¢),
 * because with fees_collector=application the platform pays Stripe's fees.
 */
export function platformFeeCents(priceCents: number, commissionBps: number) {
  const commission = Math.round((priceCents * commissionBps) / 10_000);
  const processing = Math.round(priceCents * 0.029) + 30;
  return Math.min(priceCents, commission + processing);
}

export function planForPrice(priceId: string | undefined): "pro" | "studio" | null {
  if (!priceId) return null;
  if (priceId === Deno.env.get("STRIPE_PRICE_PRO")) return "pro";
  if (priceId === Deno.env.get("STRIPE_PRICE_STUDIO")) return "studio";
  return null;
}
