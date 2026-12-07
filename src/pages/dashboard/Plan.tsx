import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/misc";
import { FeeExample, PricingTable } from "@/components/PricingTable";
import { callFunction, getMyBilling } from "@/lib/api";
import { useSeller } from "./useSeller";

export default function Plan() {
  const { shop } = useSeller();
  const [params] = useSearchParams();
  const billing = useQuery({ queryKey: ["billing", shop!.id], queryFn: () => getMyBilling(shop!.id) });
  const [busy, setBusy] = useState(false);

  async function portal() {
    setBusy(true);
    try {
      const { url } = await callFunction<{ url: string }>("billing-portal");
      window.location.assign(url);
    } catch (e) {
      toast.error((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-semibold">Plan & billing</h1>
      {params.get("upgraded") && <Card className="bg-sage p-4 text-sm">Thanks for upgrading! Your new plan becomes active as soon as Stripe confirms payment, usually within a few seconds.</Card>}
      {billing.data?.subscription_status && (
        <Card className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div className="text-sm">
            <p>Subscription: <b className="capitalize">{billing.data.subscription_status}</b></p>
            {billing.data.current_period_end && <p className="text-muted-foreground">Renews {new Date(billing.data.current_period_end).toLocaleDateString()}</p>}
          </div>
          <Button variant="outline" onClick={portal} disabled={busy}>{busy && <Loader2 className="animate-spin" />} Manage billing</Button>
        </Card>
      )}
      <PricingTable currentPlan={shop!.plan_id} />
      <FeeExample />
    </div>
  );
}
