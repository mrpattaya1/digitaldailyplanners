import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CheckCircle2, ExternalLink, Loader2, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/misc";
import { callFunction } from "@/lib/api";
import { useSeller } from "./useSeller";

export default function Payouts() {
  const { shop } = useSeller();
  const [params] = useSearchParams();
  const qc = useQueryClient();
  const [busy, setBusy] = useState<string | null>(null);
  const [status, setStatus] = useState<{ connected: boolean; payouts_enabled: boolean } | null>(null);

  async function refresh(silent = false) {
    try {
      const s = await callFunction<{ connected: boolean; payouts_enabled: boolean }>("connect-status");
      setStatus(s);
      await qc.invalidateQueries({ queryKey: ["my-shop"] });
      if (!silent && s.payouts_enabled) toast.success("Payouts are active!");
    } catch (e) {
      if (!silent) toast.error((e as Error).message);
    }
  }
  useEffect(() => { refresh(!params.get("return")); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function go(fn: "connect-onboard" | "connect-dashboard") {
    setBusy(fn);
    try {
      const { url } = await callFunction<{ url: string }>(fn);
      window.location.assign(url);
    } catch (e) {
      toast.error((e as Error).message);
      setBusy(null);
    }
  }

  const enabled = status?.payouts_enabled ?? shop!.payouts_enabled;
  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="text-3xl font-semibold">Payouts</h1>
      <Card className="p-6">
        <div className="flex items-start gap-4">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-sage">{enabled ? <CheckCircle2 className="h-6 w-6 text-secondary" /> : <Wallet className="h-6 w-6 text-secondary" />}</span>
          <div className="flex-1 space-y-2">
            <h2 className="text-xl font-semibold">{enabled ? "You're ready to get paid" : status?.connected ? "Finish your Stripe setup" : "Connect Stripe to get paid"}</h2>
            <p className="text-sm text-muted-foreground">
              {enabled
                ? "Each sale's earnings are sent to your Stripe account automatically, minus your plan's platform fee and card processing. Stripe then pays out to your bank."
                : "Stripe securely verifies your identity and bank details. It takes about 5 minutes. We never see your bank or ID information."}
            </p>
            <div className="flex flex-wrap gap-2 pt-2">
              {!enabled && (
                <Button onClick={() => go("connect-onboard")} disabled={!!busy}>
                  {busy === "connect-onboard" && <Loader2 className="animate-spin" />} {status?.connected ? "Continue setup" : "Connect with Stripe"}
                </Button>
              )}
              {status?.connected && (
                <Button variant="outline" onClick={() => go("connect-dashboard")} disabled={!!busy}>
                  {busy === "connect-dashboard" ? <Loader2 className="animate-spin" /> : <ExternalLink />} Stripe Express dashboard
                </Button>
              )}
              {status?.connected && !enabled && <Button variant="ghost" onClick={() => refresh()}>Check status</Button>}
            </div>
          </div>
        </div>
      </Card>
      <p className="text-xs text-muted-foreground">In the Stripe Express dashboard you can view payouts, update bank details and download tax forms.</p>
    </div>
  );
}
