import { Check, Loader2 } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { getPlans, callFunction } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";
import { isDemo } from "@/integrations/supabase/client";
import { cn, formatPrice } from "@/lib/utils";
import type { PlanId } from "@/integrations/supabase/types";

export function PricingTable({ currentPlan }: { currentPlan?: PlanId }) {
  const { data: plans = [] } = useQuery({ queryKey: ["plans"], queryFn: getPlans });
  const { user } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState<PlanId | null>(null);

  async function choose(id: PlanId) {
    if (isDemo) return toast("Demo preview", { description: "Plans become purchasable once Stripe is connected." });
    if (!user) return navigate(`/auth?mode=signup&next=${encodeURIComponent(id === "free" ? "/dashboard" : "/dashboard/plan")}`);
    if (id === "free") return navigate(currentPlan && currentPlan !== "free" ? "/dashboard/plan" : "/dashboard");
    setBusy(id);
    try {
      const { url } = await callFunction<{ url: string }>("subscribe", { plan: id });
      window.location.assign(url);
    } catch (e) {
      toast.error((e as Error).message);
      setBusy(null);
    }
  }

  return (
    <div className="grid gap-5 md:grid-cols-3">
      {plans.map((p) => {
        const featured = p.id === "pro";
        const current = currentPlan === p.id;
        return (
          <div key={p.id} className={cn("relative flex flex-col rounded-[1.75rem] border bg-card p-7", featured && "border-2 border-primary shadow-xl md:-translate-y-2")}>
            {featured && <span className="absolute -top-3 left-7 rounded-full bg-primary px-3 py-1 text-xs font-bold text-primary-foreground">Most popular</span>}
            <h3 className="text-2xl font-semibold">{p.name}</h3>
            <p className="mt-4 flex items-baseline gap-1">
              <span className="font-display text-5xl font-semibold">{p.price_monthly_cents ? formatPrice(p.price_monthly_cents) : "$0"}</span>
              <span className="text-sm text-muted-foreground">/month</span>
            </p>
            <p className="mt-2 text-sm font-semibold text-primary">
              {p.commission_bps === 0 ? "0% platform fee" : `${p.commission_bps / 100}% platform fee per sale`}
            </p>
            <ul className="mt-6 flex-1 space-y-3 text-sm">
              {p.features.map((f) => (
                <li key={f} className="flex gap-2.5"><Check className="mt-0.5 h-4 w-4 shrink-0 text-secondary" /> {f}</li>
              ))}
            </ul>
            <Button className="mt-8 w-full" variant={featured ? "default" : "outline"} disabled={current || busy !== null} onClick={() => choose(p.id)}>
              {busy === p.id && <Loader2 className="animate-spin" />}
              {current ? "Current plan" : p.id === "free" ? "Start free" : `Choose ${p.name}`}
            </Button>
          </div>
        );
      })}
    </div>
  );
}

export function FeeExample() {
  const price = 1500;
  const rows = [
    { name: "Starter", fee: 0.1 },
    { name: "Pro", fee: 0.05 },
    { name: "Studio", fee: 0 },
  ];
  const processing = Math.round(price * 0.029) + 30;
  return (
    <div className="overflow-x-auto rounded-2xl border">
      <table className="w-full text-sm">
        <caption className="p-4 text-left text-sm text-muted-foreground">What you earn on a {formatPrice(price)} planner sale</caption>
        <thead className="bg-muted/60 text-left">
          <tr><th className="p-3 font-semibold">Plan</th><th className="p-3 font-semibold">Platform fee</th><th className="p-3 font-semibold">Card processing</th><th className="p-3 font-semibold">You keep</th></tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const f = Math.round(price * r.fee);
            return (
              <tr key={r.name} className="border-t">
                <td className="p-3 font-semibold">{r.name}</td>
                <td className="p-3">{formatPrice(f)}</td>
                <td className="p-3">{formatPrice(processing)}</td>
                <td className="p-3 font-bold text-secondary">{formatPrice(price - f - processing)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
