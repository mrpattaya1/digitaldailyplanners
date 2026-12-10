import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { PackageOpen, Pencil, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge, Card, EmptyState } from "@/components/ui/misc";
import { ProductImage } from "@/components/product/ProductCard";
import { getMyProducts, getPlans } from "@/lib/api";
import { formatPrice } from "@/lib/utils";
import { useSeller } from "./useSeller";

export default function Listings() {
  const { shop } = useSeller();
  const { data = [], isLoading } = useQuery({ queryKey: ["my-products", shop!.id], queryFn: () => getMyProducts(shop!.id) });
  const plans = useQuery({ queryKey: ["plans"], queryFn: getPlans });
  const plan = plans.data?.find((p) => p.id === shop!.plan_id);
  const live = data.filter((p) => p.status === "published").length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold">Listings</h1>
          {plan && <p className="text-sm text-muted-foreground">{live} of {plan.max_listings ?? "unlimited"} live listings on {plan.name}. {plan.max_listings && live >= plan.max_listings && <Link to="/dashboard/plan" className="font-semibold text-primary underline">Upgrade for more</Link>}</p>}
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline"><Link to="/dashboard/listings/import"><PackageOpen /> Import kit</Link></Button>
          <Button asChild><Link to="/dashboard/listings/new"><Plus /> New listing</Link></Button>
        </div>
      </div>
      {!isLoading && !data.length ? (
        <EmptyState title="No listings yet">Add your first planner. It takes about 3 minutes.</EmptyState>
      ) : (
        <Card className="divide-y">
          {data.map((p) => (
            <div key={p.id} className="flex items-center gap-4 p-4">
              <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-muted"><ProductImage product={p} /></div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{p.title}</p>
                <p className="text-xs text-muted-foreground">{p.price_cents ? formatPrice(p.price_cents) : "Free"} · {p.sales_count} sales · {p.favorites_count} favorites</p>
              </div>
              <Badge tone={p.status === "published" ? "sage" : "muted"}>{p.status}</Badge>
              <Button asChild size="icon" variant="ghost" aria-label={`Edit ${p.title}`}><Link to={`/dashboard/listings/${p.id}`}><Pencil /></Link></Button>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}
