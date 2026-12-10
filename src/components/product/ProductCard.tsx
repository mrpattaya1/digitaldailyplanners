import { Heart } from "lucide-react";
import { Link } from "react-router-dom";
import type { Product } from "@/integrations/supabase/types";
import { cn, formatPrice } from "@/lib/utils";
import { Stars } from "@/components/ui/misc";
import { useFavorites } from "@/hooks/useFavorites";
import { PlannerCover } from "./PlannerCover";
import { OriginalsBadge } from "@/components/OriginalsBadge";

export function ProductImage({ product, className }: { product: Product; className?: string }) {
  return product.cover_url ? (
    <img src={product.cover_url} alt={product.title} loading="lazy" decoding="async" className={cn("h-full w-full object-cover", className)} />
  ) : (
    <PlannerCover seed={product.id} title={product.title} year={product.planner_year} category={product.category} className={cn("h-full w-full", className)} />
  );
}

export function ProductCard({ product }: { product: Product }) {
  const fav = useFavorites();
  const isFav = fav.isFavorite(product.id);
  const bestseller = product.sales_count > 2000;
  return (
    <article className="group relative animate-fade-up">
      <Link to={`/listing/${product.slug}`} className="block rounded-2xl focus-visible:ring-offset-4" aria-label={product.title}>
        <div className="relative aspect-square overflow-hidden rounded-2xl bg-muted">
          <ProductImage product={product} className="transition-transform duration-500 group-hover:scale-[1.04]" />
        </div>
        <div className="mt-2.5 space-y-1 px-0.5">
          <h3 className="line-clamp-2 font-sans text-sm font-medium leading-snug tracking-normal text-foreground/90">{product.title}</h3>
          <div className="flex items-center gap-1.5">
            <Stars value={product.rating_avg} count={product.rating_count} size={12} />
          </div>
          <div className="flex flex-wrap items-baseline gap-x-2">
            <span className={cn("text-base font-bold", product.price_cents === 0 && "text-secondary")}>
              {product.price_cents === 0 ? "Free" : formatPrice(product.price_cents)}
            </span>
          </div>
          <p className="truncate text-xs text-muted-foreground">{product.shop?.is_official ? "Digital Daily Planners" : product.shop?.name}</p>
          <div className="flex flex-wrap gap-1 pt-0.5">
            {product.shop?.is_official && <OriginalsBadge />}
            {bestseller && <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-semibold text-accent-foreground">Bestseller</span>}
            <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium">Instant download</span>
          </div>
        </div>
      </Link>
      <button
        type="button"
        onClick={() => fav.toggle(product.id)}
        aria-pressed={isFav}
        aria-label={isFav ? "Remove from favorites" : "Save to favorites"}
        className="absolute right-2.5 top-2.5 grid h-9 w-9 place-items-center rounded-full bg-white/95 text-neutral-800 shadow-md transition hover:scale-110 dark:bg-neutral-900/90 dark:text-white"
      >
        <Heart className={cn("h-[18px] w-[18px]", isFav && "fill-primary text-primary")} />
      </button>
    </article>
  );
}

export function ProductGrid({ products, loading, cols = "default" }: { products: Product[]; loading?: boolean; cols?: "default" | "wide" }) {
  const grid = cols === "wide"
    ? "grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"
    : "grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4";
  if (loading)
    return (
      <div className={grid}>
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="space-y-2">
            <div className="aspect-square animate-pulse rounded-2xl bg-muted" />
            <div className="h-4 w-4/5 animate-pulse rounded bg-muted" />
            <div className="h-4 w-1/3 animate-pulse rounded bg-muted" />
          </div>
        ))}
      </div>
    );
  return <div className={grid}>{products.map((p) => <ProductCard key={p.id} product={p} />)}</div>;
}
