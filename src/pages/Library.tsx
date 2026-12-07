import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CheckCircle2, Download, ExternalLink, Library as LibraryIcon, Loader2, Star } from "lucide-react";
import { Seo } from "@/components/layout/Seo";
import { ProductImage } from "@/components/product/ProductCard";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { EmptyState, Skeleton } from "@/components/ui/misc";
import { useAuth } from "@/hooks/useAuth";
import { callFunction, getPurchases, submitReview } from "@/lib/api";
import { cn, formatPrice } from "@/lib/utils";
import type { Product } from "@/integrations/supabase/types";

type DL = { id: string; label: string; kind: "file" | "link"; url: string; size_bytes?: number | null };

export default function Library() {
  const { user } = useAuth();
  const [params] = useSearchParams();
  const justBought = params.get("order");
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["purchases", user!.id],
    queryFn: () => getPurchases(user!.id),
    // The webhook may land a few seconds after redirect: poll briefly.
    refetchInterval: (q) => (justBought && !q.state.data?.some((o) => o.id === justBought) ? 2000 : false),
  });

  return (
    <div className="container max-w-4xl py-10">
      <Seo title="Your purchases" description="Your digital downloads." path="/library" noindex />
      <h1 className="text-3xl font-semibold md:text-4xl">Purchases & downloads</h1>
      {justBought && (
        <div className="mt-6 flex items-center gap-3 rounded-2xl bg-sage p-4 text-sm">
          {data?.some((o) => o.id === justBought) ? <CheckCircle2 className="h-5 w-5 text-secondary" /> : <Loader2 className="h-5 w-5 animate-spin" />}
          {data?.some((o) => o.id === justBought) ? "Thank you! Your purchase is ready to download." : "Confirming your payment…"}
        </div>
      )}
      <div className="mt-8 space-y-4">
        {isLoading && [1, 2].map((i) => <Skeleton key={i} className="h-32" />)}
        {!isLoading && !data?.length && (
          <EmptyState icon={<LibraryIcon className="h-10 w-10" />} title="No purchases yet">
            When you buy a planner, it'll live here forever. <Link to="/" className="font-semibold text-foreground underline">Start browsing</Link>
          </EmptyState>
        )}
        {data?.map((o) => <PurchaseRow key={o.id} order={o} product={o.product} onReviewed={() => qc.invalidateQueries({ queryKey: ["reviews"] })} />)}
      </div>
    </div>
  );
}

function PurchaseRow({ order, product, onReviewed }: { order: { id: string; status: string; amount_cents: number; created_at: string; product_title: string; product_id: string }; product: Product | null; onReviewed: () => void }) {
  const [files, setFiles] = useState<DL[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const refunded = order.status === "refunded";

  async function load() {
    setLoading(true);
    try {
      const r = await callFunction<{ files: DL[] }>("downloads", { product_id: order.product_id });
      setFiles(r.files);
      if (!r.files.length) toast("The seller hasn't attached files yet. We've let them know.");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <article className="rounded-3xl border bg-card p-4 sm:p-5">
      <div className="flex gap-4">
        <Link to={product ? `/listing/${product.slug}` : "#"} className="h-24 w-24 shrink-0 overflow-hidden rounded-2xl bg-muted">
          {product && <ProductImage product={product} />}
        </Link>
        <div className="min-w-0 flex-1">
          <h2 className="line-clamp-2 font-sans text-base font-semibold tracking-normal">{order.product_title}</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            {product?.shop?.name} · {new Date(order.created_at).toLocaleDateString()} · {order.amount_cents ? formatPrice(order.amount_cents) : "Free"}
            {refunded && <span className="ml-2 font-semibold text-destructive">Refunded</span>}
          </p>
          {!refunded && (
            <div className="mt-3 flex flex-wrap gap-2">
              <Button size="sm" variant="dark" onClick={load} disabled={loading}>
                {loading ? <Loader2 className="animate-spin" /> : <Download />} {files ? "Refresh links" : "Download"}
              </Button>
              <Button size="sm" variant="soft" onClick={() => setReviewOpen((v) => !v)}><Star /> Leave a review</Button>
            </div>
          )}
        </div>
      </div>
      {files && files.length > 0 && (
        <ul className="mt-4 space-y-2 rounded-2xl bg-muted/60 p-3">
          {files.map((f) => (
            <li key={f.id}>
              <a href={f.url} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between gap-3 rounded-xl px-3 py-2 text-sm hover:bg-background">
                <span className="truncate font-medium">{f.label}</span>
                <span className="flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground">
                  {f.size_bytes ? `${(f.size_bytes / 1048576).toFixed(1)} MB` : ""}
                  {f.kind === "link" ? <ExternalLink className="h-4 w-4" /> : <Download className="h-4 w-4" />}
                </span>
              </a>
            </li>
          ))}
          <li className="px-3 pt-1 text-[11px] text-muted-foreground">Links are private and expire after 5 minutes. Click Download again any time for fresh ones.</li>
        </ul>
      )}
      {reviewOpen && <ReviewForm productId={order.product_id} onDone={() => { setReviewOpen(false); onReviewed(); }} />}
    </article>
  );
}

function ReviewForm({ productId, onDone }: { productId: string; onDone: () => void }) {
  const [rating, setRating] = useState(5);
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="mt-4 space-y-3 rounded-2xl border p-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        try {
          await submitReview(productId, rating, body.trim());
          toast.success("Thanks for your review!");
          onDone();
        } catch (err) {
          toast.error((err as Error).message);
        } finally {
          setBusy(false);
        }
      }}
    >
      <fieldset>
        <legend className="mb-1 text-sm font-semibold">Your rating</legend>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" onClick={() => setRating(n)} aria-label={`${n} stars`} aria-pressed={rating === n}>
              <Star className={cn("h-7 w-7 text-star", n <= rating ? "fill-star" : "fill-transparent")} />
            </button>
          ))}
        </div>
      </fieldset>
      <Textarea value={body} onChange={(e) => setBody(e.target.value)} maxLength={2000} placeholder="What did you love? Which app do you use it in?" aria-label="Review" />
      <Button type="submit" size="sm" disabled={busy}>{busy && <Loader2 className="animate-spin" />} Post review</Button>
    </form>
  );
}
