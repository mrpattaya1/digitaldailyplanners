import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Circle, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge, Card } from "@/components/ui/misc";
import { getSellerOrders, getSellerStats } from "@/lib/api";
import { formatPrice } from "@/lib/utils";
import { useSeller } from "./useSeller";

export default function Overview() {
  const { shop } = useSeller();
  const stats = useQuery({ queryKey: ["seller-stats"], queryFn: getSellerStats });
  const orders = useQuery({ queryKey: ["seller-orders", shop!.id], queryFn: () => getSellerOrders(shop!.id) });
  const s = stats.data;
  const steps = [
    { done: true, label: "Create your shop", to: "/dashboard/shop" },
    { done: shop!.payouts_enabled, label: "Connect Stripe payouts", to: "/dashboard/payouts" },
    { done: (s?.listings_published ?? 0) > 0, label: "Publish your first listing", to: "/dashboard/listings/new" },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-semibold">Overview</h1>
        <Button asChild><Link to="/dashboard/listings/new"><Plus /> New listing</Link></Button>
      </div>

      {steps.some((x) => !x.done) && (
        <Card className="p-6">
          <h2 className="mb-4 text-lg font-semibold">Get ready to sell</h2>
          <ol className="space-y-3">
            {steps.map((st) => (
              <li key={st.label}>
                <Link to={st.to} className="flex items-center gap-3 text-sm hover:underline">
                  {st.done ? <CheckCircle2 className="h-5 w-5 text-secondary" /> : <Circle className="h-5 w-5 text-muted-foreground" />}
                  <span className={st.done ? "text-muted-foreground line-through" : "font-semibold"}>{st.label}</span>
                </Link>
              </li>
            ))}
          </ol>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Revenue (all time)" value={formatPrice(s?.revenue_cents ?? 0)} />
        <Stat label="Last 30 days" value={formatPrice(s?.last30_revenue_cents ?? 0)} />
        <Stat label="Orders" value={(s?.orders_count ?? 0).toLocaleString()} />
        <Stat label="Live listings" value={String(s?.listings_published ?? 0)} />
      </div>
      <p className="text-xs text-muted-foreground">Revenue is the gross sale amount. Platform and processing fees ({formatPrice(s?.fees_cents ?? 0)} to date) are deducted before Stripe pays you.</p>

      <Card>
        <h2 className="border-b p-5 text-lg font-semibold">Recent sales</h2>
        {orders.data?.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-muted-foreground"><tr><th className="p-4 font-medium">Item</th><th className="p-4 font-medium">Date</th><th className="p-4 font-medium">Amount</th><th className="p-4 font-medium">Status</th></tr></thead>
              <tbody>
                {orders.data.slice(0, 20).map((o) => (
                  <tr key={o.id} className="border-t">
                    <td className="max-w-xs truncate p-4">{o.product_title}</td>
                    <td className="p-4 text-muted-foreground">{new Date(o.created_at).toLocaleDateString()}</td>
                    <td className="p-4 font-semibold">{o.amount_cents ? formatPrice(o.amount_cents) : "Free"}</td>
                    <td className="p-4"><Badge tone={o.status === "paid" ? "sage" : "muted"}>{o.status}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="p-5 text-sm text-muted-foreground">No sales yet. Share your shop link to get your first one!</p>
        )}
      </Card>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <Card className="p-5">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 font-display text-3xl font-semibold">{value}</p>
    </Card>
  );
}
