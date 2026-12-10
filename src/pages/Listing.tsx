import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { BadgeCheck, CalendarDays, Download, FileText, Heart, Link2, Loader2, Lock, MonitorSmartphone, RefreshCw } from "lucide-react";
import { Seo, breadcrumbLd } from "@/components/layout/Seo";
import { ProductGrid, ProductImage } from "@/components/product/ProductCard";
import { Button } from "@/components/ui/button";
import { Badge, Skeleton, Stars } from "@/components/ui/misc";
import { categoryBySlug } from "@/data/catalog";
import { useAuth } from "@/hooks/useAuth";
import { useFavorites } from "@/hooks/useFavorites";
import { isDemo } from "@/integrations/supabase/client";
import { callFunction, getProduct, getReviews, searchProducts } from "@/lib/api";
import { cn, formatPrice, SITE_URL } from "@/lib/utils";
import NotFound from "./NotFound";
import { OriginalsBadge, ORIGINALS_NAME } from "@/components/OriginalsBadge";

export default function Listing() {
  const { slug = "" } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const fav = useFavorites();
  const [buying, setBuying] = useState(false);
  const [imgIdx, setImgIdx] = useState(0);

  const { data: product, isLoading } = useQuery({ queryKey: ["product", slug], queryFn: () => getProduct(slug) });
  const reviews = useQuery({ queryKey: ["reviews", product?.id], queryFn: () => getReviews(product!.id), enabled: !!product });
  const more = useQuery({
    queryKey: ["more", product?.shop_id],
    queryFn: () => searchProducts({ shopId: product!.shop_id, sort: "bestselling", limit: 5 }),
    enabled: !!product,
  });

  if (isLoading)
    return (
      <div className="container grid gap-10 py-8 lg:grid-cols-[1.3fr_1fr]">
        <Skeleton className="aspect-square" />
        <div className="space-y-4"><Skeleton className="h-8 w-3/4" /><Skeleton className="h-6 w-1/3" /><Skeleton className="h-12 w-full" /></div>
      </div>
    );
  if (!product) return <NotFound />;

  const cat = categoryBySlug(product.category);
  const images = [product.cover_url, ...product.preview_urls].filter(Boolean) as string[];
  const isFav = fav.isFavorite(product.id);
  const isLink = product.formats.some((f) => f.endsWith("-link"));
  const path = `/listing/${product.slug}`;
  const official = !!product.shop?.is_official;
  const sellerName = official ? ORIGINALS_NAME : product.shop?.name;
  const sellerHref = official ? "/originals" : `/shop/${product.shop?.slug}`;

  async function buy() {
    if (isDemo) return toast("Demo preview", { description: "Checkout goes live once Supabase and Stripe are connected." });
    if (!user) return navigate(`/auth?next=${encodeURIComponent(path)}`);
    setBuying(true);
    try {
      const res = await callFunction<{ url?: string; redirect?: string; free?: boolean; already_owned?: boolean }>("checkout", { product_id: product!.id });
      if (res.url) window.location.assign(res.url);
      else {
        toast.success(res.already_owned ? "You already own this. It's in your Library." : "Added to your Library!");
        navigate(res.redirect ?? "/library");
      }
    } catch (e) {
      toast.error((e as Error).message);
      setBuying(false);
    }
  }

  const counts = [5, 4, 3, 2, 1].map((s) => (reviews.data ?? []).filter((r) => r.rating === s).length);
  const productLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    description: product.description.slice(0, 500),
    image: product.cover_url ? [product.cover_url, ...product.preview_urls] : [`${SITE_URL}/og-image.png`],
    sku: product.id,
    category: cat?.name,
    brand: { "@type": "Brand", name: official ? "Digital Daily Planners" : product.shop?.name },
    offers: {
      "@type": "Offer",
      url: `${SITE_URL}${path}`,
      priceCurrency: "USD",
      price: (product.price_cents / 100).toFixed(2),
      availability: "https://schema.org/InStock",
      itemCondition: "https://schema.org/NewCondition",
      seller: { "@type": "Organization", name: official ? "Digital Daily Planners" : product.shop?.name },
    },
    ...(product.rating_count > 0 && {
      aggregateRating: { "@type": "AggregateRating", ratingValue: Number(product.rating_avg).toFixed(1), reviewCount: product.rating_count },
      review: (reviews.data ?? []).slice(0, 5).map((r) => ({
        "@type": "Review",
        reviewRating: { "@type": "Rating", ratingValue: r.rating },
        author: { "@type": "Person", name: r.reviewer_name },
        reviewBody: r.body,
        datePublished: r.created_at.slice(0, 10),
      })),
    }),
  };

  return (
    <>
      <Seo
        title={product.title}
        description={`${product.title} by ${sellerName}. ${product.compatible_apps.slice(0, 4).join(", ")} compatible. ${product.price_cents ? formatPrice(product.price_cents) : "Free"} · instant download.`}
        path={path}
        image={product.cover_url ?? undefined}
        type="product"
        jsonLd={[productLd, breadcrumbLd([{ name: "Home", path: "/" }, { name: cat?.name ?? "Shop", path: `/c/${product.category}` }, { name: product.title, path }])]}
      />
      <div className="container pb-24 pt-6 md:pt-8 lg:pb-8">
        <nav aria-label="Breadcrumb" className="mb-4 text-xs text-muted-foreground">
          <Link to="/" className="hover:underline">Home</Link> / <Link to={`/c/${product.category}`} className="hover:underline">{cat?.name}</Link>
        </nav>

        <div className="grid gap-8 lg:grid-cols-[1.35fr_1fr] lg:gap-12">
          {/* Gallery */}
          <div className="flex flex-col-reverse gap-3 md:flex-row">
            {images.length > 1 && (
              <div className="scrollbar-none flex gap-2 overflow-x-auto md:w-20 md:flex-col">
                {images.map((src, i) => (
                  <button key={src} onClick={() => setImgIdx(i)} aria-label={`Show image ${i + 1}`}
                    className={cn("aspect-square w-16 shrink-0 overflow-hidden rounded-xl border-2 md:w-full", i === imgIdx ? "border-foreground" : "border-transparent opacity-70 hover:opacity-100")}>
                    <img src={src} alt="" className="h-full w-full object-cover" loading="lazy" />
                  </button>
                ))}
              </div>
            )}
            <div className="relative aspect-square flex-1 overflow-hidden rounded-3xl bg-muted">
              {images.length ? <img src={images[imgIdx]} alt={product.title} className="h-full w-full object-cover" /> : <ProductImage product={product} />}
              <button onClick={() => fav.toggle(product.id)} aria-pressed={isFav} aria-label={isFav ? "Remove from favorites" : "Save to favorites"}
                className="absolute right-4 top-4 grid h-11 w-11 place-items-center rounded-full bg-white text-neutral-800 shadow-md transition hover:scale-110">
                <Heart className={cn("h-5 w-5", isFav && "fill-primary text-primary")} />
              </button>
            </div>
          </div>

          {/* Buy box */}
          <div className="space-y-5">
            <div className="flex flex-wrap gap-2">
              {official && <OriginalsBadge size="md" />}
              {product.sales_count > 2000 && <Badge tone="primary">Bestseller · {product.sales_count.toLocaleString()} sales</Badge>}
            </div>
            <p className="text-3xl font-bold">{product.price_cents === 0 ? "Free" : formatPrice(product.price_cents)}</p>
            <h1 className="font-sans text-xl font-medium leading-snug tracking-normal md:text-2xl">{product.title}</h1>
            <div className="flex flex-wrap items-center gap-3 text-sm">
              <Link to={sellerHref} className="font-semibold underline underline-offset-4 hover:text-primary">{sellerName}</Link>
              <a href="#reviews" className="flex items-center gap-1.5"><Stars value={product.rating_avg} count={product.rating_count} /></a>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {product.compatible_apps.map((a) => <Badge key={a} tone="sage">{a}</Badge>)}
            </div>

            <Button size="lg" variant="dark" className="w-full" onClick={buy} disabled={buying}>
              {buying ? <Loader2 className="animate-spin" /> : <Download />}
              {product.price_cents === 0 ? "Get it free" : "Buy now"}
            </Button>
            <Button size="lg" variant="outline" className="w-full" onClick={() => fav.toggle(product.id)}>
              <Heart className={cn(isFav && "fill-primary text-primary")} /> {isFav ? "Saved to favorites" : "Add to favorites"}
            </Button>

            <ul className="space-y-3 rounded-2xl bg-muted/60 p-5 text-sm">
              <li className="flex gap-3"><Download className="mt-0.5 h-4 w-4 shrink-0 text-secondary" /> <span><b>Instant digital download.</b> Your files are ready in your Library right after checkout.</span></li>
              <li className="flex gap-3"><Lock className="mt-0.5 h-4 w-4 shrink-0 text-secondary" /> <span><b>Secure checkout</b> with Stripe. Cards, Apple Pay and Google Pay are accepted.</span></li>
              {official && <li className="flex gap-3"><BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-secondary" /> <span><b>An official Original,</b> designed, tested and supported by the Digital Daily Planners team.</span></li>}
              <li className="flex gap-3"><BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-secondary" /> <span><b>Help guarantee.</b> If a file is broken or not as described, we'll make it right.</span></li>
              <li className="flex gap-3"><RefreshCw className="mt-0.5 h-4 w-4 shrink-0 text-secondary" /> <span>Seller updates appear in your Library automatically.</span></li>
            </ul>

            <section aria-labelledby="details-h" className="rounded-2xl border p-5">
              <h2 id="details-h" className="mb-3 font-sans text-base font-bold tracking-normal">Item details</h2>
              <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2.5 text-sm">
                <Detail icon={isLink ? Link2 : FileText} k="Delivery" v={isLink ? "Template link" : product.formats.map((f) => f.toUpperCase()).join(", ") || "PDF"} />
                {product.planner_year && <Detail icon={CalendarDays} k="Year" v={String(product.planner_year)} />}
                {!isLink && product.category !== "stickers" && <Detail icon={CalendarDays} k="Dates" v={product.dated ? "Dated" : "Undated"} />}
                {product.week_start && <Detail icon={CalendarDays} k="Week starts" v={product.week_start === "both" ? "Monday & Sunday versions" : product.week_start} />}
                {product.orientation && <Detail icon={MonitorSmartphone} k="Orientation" v={product.orientation} />}
                {product.hyperlinked && <Detail icon={Link2} k="Hyperlinked" v="Yes, tabs & calendar" />}
                {product.page_count && <Detail icon={FileText} k="Pages" v={product.page_count.toLocaleString()} />}
              </dl>
            </section>
          </div>
        </div>

        <div className="mt-12 grid gap-12 lg:grid-cols-[1.35fr_1fr]">
          <section aria-labelledby="desc-h">
            <h2 id="desc-h" className="mb-4 text-2xl font-semibold">Description</h2>
            <div className="whitespace-pre-line leading-relaxed text-foreground/85">{product.description}</div>
            {product.tags.length > 0 && (
              <div className="mt-6 flex flex-wrap gap-2">
                {product.tags.map((t) => <Link key={t} to={`/search?q=${encodeURIComponent(t)}`} className="rounded-full border px-3 py-1 text-xs hover:border-foreground">{t}</Link>)}
              </div>
            )}
          </section>

          <section id="reviews" aria-labelledby="rev-h" className="scroll-mt-28">
            <h2 id="rev-h" className="mb-4 text-2xl font-semibold">Reviews</h2>
            {product.rating_count > 0 ? (
              <>
                <div className="mb-6 flex items-center gap-6 rounded-2xl bg-muted/60 p-5">
                  <div className="text-center">
                    <p className="font-display text-5xl font-semibold">{Number(product.rating_avg).toFixed(1)}</p>
                    <Stars value={product.rating_avg} />
                    <p className="mt-1 text-xs text-muted-foreground">{product.rating_count.toLocaleString()} reviews</p>
                  </div>
                  <div className="flex-1 space-y-1">
                    {counts.map((c, i) => (
                      <div key={i} className="flex items-center gap-2 text-xs">
                        <span className="w-3">{5 - i}</span>
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-border">
                          <div className="h-full rounded-full bg-star" style={{ width: `${reviews.data?.length ? (c / reviews.data.length) * 100 : 0}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                <ul className="space-y-6">
                  {(reviews.data ?? []).map((r) => (
                    <li key={r.id} className="border-b pb-6 last:border-0">
                      <div className="flex items-center justify-between">
                        <Stars value={r.rating} size={13} />
                        <time className="text-xs text-muted-foreground" dateTime={r.created_at}>{new Date(r.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</time>
                      </div>
                      <p className="mt-2 text-sm leading-relaxed">{r.body}</p>
                      <p className="mt-2 flex items-center gap-1 text-xs text-muted-foreground"><BadgeCheck className="h-3.5 w-3.5 text-secondary" /> {r.reviewer_name}, verified buyer</p>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">No reviews yet. Buyers can leave a review from their Library after purchase.</p>
            )}
          </section>
        </div>

        {(more.data?.items.filter((p) => p.id !== product.id).length ?? 0) > 0 && (
          <section className="mt-16" aria-labelledby="more-h">
            <div className="mb-6 flex items-end justify-between">
              <h2 id="more-h" className="text-2xl font-semibold">More from {sellerName}</h2>
              <Link to={sellerHref} className="text-sm font-semibold hover:underline">{official ? "See all Originals" : "Visit shop"}</Link>
            </div>
            <ProductGrid products={more.data!.items.filter((p) => p.id !== product.id).slice(0, 4)} />
          </section>
        )}
      </div>

      {/* Mobile sticky buy bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 border-t bg-background/95 p-3 backdrop-blur lg:hidden">
        <p className="text-lg font-bold">{product.price_cents === 0 ? "Free" : formatPrice(product.price_cents)}</p>
        <Button variant="dark" className="flex-1" onClick={buy} disabled={buying}>{buying ? <Loader2 className="animate-spin" /> : "Buy now"}</Button>
      </div>
    </>
  );
}

function Detail({ icon: Icon, k, v }: { icon: React.ComponentType<{ className?: string }>; k: string; v: string }) {
  return (
    <>
      <dt className="flex items-center gap-2 text-muted-foreground"><Icon className="h-4 w-4" /> {k}</dt>
      <dd className="font-medium capitalize">{v}</dd>
    </>
  );
}
