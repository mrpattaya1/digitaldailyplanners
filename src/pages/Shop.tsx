import { Navigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { BadgeCheck, Download } from "lucide-react";
import { Seo, breadcrumbLd } from "@/components/layout/Seo";
import { ProductGrid } from "@/components/product/ProductCard";
import { PlannerCover } from "@/components/product/PlannerCover";
import { Badge, Skeleton, Stars } from "@/components/ui/misc";
import { getShop, searchProducts } from "@/lib/api";
import { SITE_URL } from "@/lib/utils";
import NotFound from "./NotFound";

export default function Shop() {
  const { slug = "" } = useParams();
  const { data: shop, isLoading } = useQuery({ queryKey: ["shop", slug], queryFn: () => getShop(slug) });
  const products = useQuery({ queryKey: ["shop-products", shop?.id], queryFn: () => searchProducts({ shopId: shop!.id, sort: "bestselling", limit: 60 }), enabled: !!shop });

  if (isLoading) return <div className="container py-10"><Skeleton className="h-48 w-full" /></div>;
  if (!shop) return <NotFound />;
  if (shop.is_official) return <Navigate to="/originals" replace />;

  const path = `/shop/${shop.slug}`;
  return (
    <>
      <Seo
        title={`${shop.name} — Digital Planners & Templates`}
        description={shop.tagline ? `${shop.tagline}. Shop ${shop.name}'s digital planners on Digital Daily Planners.` : `Shop digital planners from ${shop.name}.`}
        path={path}
        image={shop.banner_url ?? shop.logo_url ?? undefined}
        type="profile"
        jsonLd={[
          {
            "@context": "https://schema.org",
            "@type": "Store",
            name: shop.name,
            url: `${SITE_URL}${path}`,
            description: shop.description ?? shop.tagline ?? undefined,
            ...(shop.rating_count > 0 && { aggregateRating: { "@type": "AggregateRating", ratingValue: Number(shop.rating_avg).toFixed(1), reviewCount: shop.rating_count } }),
          },
          breadcrumbLd([{ name: "Home", path: "/" }, { name: shop.name, path }]),
        ]}
      />
      <div className="h-40 w-full overflow-hidden bg-muted md:h-56">
        {shop.banner_url ? <img src={shop.banner_url} alt="" className="h-full w-full object-cover" /> : <PlannerCover seed={`${shop.id}-banner`} title=" " category="stickers" className="h-full w-full opacity-70" />}
      </div>
      <div className="container">
        <div className="-mt-12 flex flex-col gap-5 border-b pb-8 md:flex-row md:items-end">
          <div className="h-28 w-28 overflow-hidden rounded-3xl border-4 border-background bg-card shadow-lg">
            {shop.logo_url ? <img src={shop.logo_url} alt={`${shop.name} logo`} className="h-full w-full object-cover" /> : <PlannerCover seed={shop.id} title={shop.name} className="h-full w-full" />}
          </div>
          <div className="flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-3xl font-semibold">{shop.name}</h1>
              {shop.plan_id === "studio" && <Badge tone="primary"><BadgeCheck className="h-3.5 w-3.5" /> Studio seller</Badge>}
            </div>
            {shop.tagline && <p className="text-muted-foreground">{shop.tagline}</p>}
            <div className="flex flex-wrap items-center gap-4 text-sm">
              <Stars value={shop.rating_avg} count={shop.rating_count} />
              <span className="flex items-center gap-1.5 text-muted-foreground"><Download className="h-4 w-4" /> {shop.sales_count.toLocaleString()} sales</span>
              <span className="text-muted-foreground">On DDP since {new Date(shop.created_at).getFullYear()}</span>
            </div>
          </div>
        </div>
        <div className="grid gap-10 py-10 lg:grid-cols-[1fr_280px]">
          <section aria-labelledby="items-h">
            <h2 id="items-h" className="mb-6 text-2xl font-semibold">All items <span className="text-base font-normal text-muted-foreground">({products.data?.total ?? 0})</span></h2>
            <ProductGrid products={products.data?.items ?? []} loading={products.isLoading} />
          </section>
          {shop.description && (
            <aside className="h-fit rounded-3xl border p-6">
              <h2 className="mb-3 text-lg font-semibold">About the shop</h2>
              <p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground">{shop.description}</p>
            </aside>
          )}
        </div>
      </div>
    </>
  );
}
