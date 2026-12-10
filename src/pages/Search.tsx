import { useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { SlidersHorizontal, X } from "lucide-react";
import { Seo, breadcrumbLd } from "@/components/layout/Seo";
import { ProductGrid } from "@/components/product/ProductCard";
import { Button } from "@/components/ui/button";
import { EmptyState, Stars } from "@/components/ui/misc";
import { APPS, CATEGORIES, SORTS, categoryBySlug, type SortId } from "@/data/catalog";
import { searchProducts } from "@/lib/api";
import { cn, SITE_URL } from "@/lib/utils";
import NotFound from "./NotFound";

const PRICE_STEPS = [
  { label: "Any price", v: "" },
  { label: "Under $5", v: "500" },
  { label: "Under $10", v: "1000" },
  { label: "Under $20", v: "2000" },
];
const PAGE = 24;

export default function Search() {
  const { category: catSlug } = useParams();
  const [params, setParams] = useSearchParams();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const category = categoryBySlug(catSlug ?? params.get("category") ?? undefined);

  const q = params.get("q") ?? "";
  const apps = params.getAll("app");
  const dated = (params.get("dated") as "dated" | "undated" | null) ?? undefined;
  const maxPrice = params.get("max") ?? "";
  const free = params.get("free") === "1";
  const hyperlinked = params.get("linked") === "1";
  const minRating = Number(params.get("rating") ?? 0) || undefined;
  const sort = (params.get("sort") as SortId) || "relevance";
  const page = Math.max(1, Number(params.get("page") ?? 1));
  const by = (params.get("by") as "originals" | "creators" | null) ?? undefined;

  const query = useQuery({
    queryKey: ["search", catSlug, params.toString()],
    queryFn: () =>
      searchProducts({ q, seller: by, category: category?.slug, apps, dated, maxPrice: maxPrice ? Number(maxPrice) : undefined, free, hyperlinked, minRating, sort, page, limit: PAGE }),
    placeholderData: keepPreviousData,
  });

  if (catSlug && !category) return <NotFound />;

  const update = (mut: (p: URLSearchParams) => void) => {
    const next = new URLSearchParams(params);
    mut(next);
    next.delete("page");
    setParams(next, { replace: true });
  };
  const toggleApp = (a: string) =>
    update((p) => {
      const cur = p.getAll("app");
      p.delete("app");
      (cur.includes(a) ? cur.filter((x) => x !== a) : [...cur, a]).forEach((x) => p.append("app", x));
    });
  const setOne = (k: string, v: string) => update((p) => (v ? p.set(k, v) : p.delete(k)));
  const activeCount = (by ? 1 : 0) + apps.length + (dated ? 1 : 0) + (maxPrice ? 1 : 0) + (free ? 1 : 0) + (hyperlinked ? 1 : 0) + (minRating ? 1 : 0);

  const title = category ? category.name : q ? `“${q}”` : "All digital planners & templates";
  const path = category ? `/c/${category.slug}` : `/search${q ? `?q=${encodeURIComponent(q)}` : ""}`;
  const total = query.data?.total ?? 0;
  const pages = Math.ceil(total / PAGE);

  const filters = (
    <div className="space-y-7">
      <FilterGroup title="Sold by">
        {[["", "Everyone"], ["originals", "Digital Daily Planners Originals"], ["creators", "Independent creators"]].map(([v, l]) => (
          <Radio key={v} name="by" checked={(by ?? "") === v} onChange={() => setOne("by", v)} label={l} />
        ))}
      </FilterGroup>
      <FilterGroup title="Category">
        <ul className="space-y-1 text-sm">
          <li><Link to={`/search${q ? `?q=${encodeURIComponent(q)}` : ""}`} className={cn("block rounded-lg px-2 py-1 hover:bg-muted", !category && "font-bold")}>All categories</Link></li>
          {CATEGORIES.map((c) => (
            <li key={c.slug}><Link to={`/c/${c.slug}${q ? `?q=${encodeURIComponent(q)}` : ""}`} className={cn("block rounded-lg px-2 py-1 hover:bg-muted", category?.slug === c.slug && "bg-muted font-bold")}>{c.name}</Link></li>
          ))}
        </ul>
      </FilterGroup>
      <FilterGroup title="Works with">
        <div className="flex flex-wrap gap-2">
          {APPS.map((a) => (
            <button key={a} onClick={() => toggleApp(a)} aria-pressed={apps.includes(a)}
              className={cn("rounded-full border px-3 py-1.5 text-xs font-semibold transition", apps.includes(a) ? "border-foreground bg-foreground text-background" : "hover:border-foreground")}>
              {a}
            </button>
          ))}
        </div>
      </FilterGroup>
      <FilterGroup title="Calendar">
        {[["", "Any"], ["dated", "Dated (e.g. 2027)"], ["undated", "Undated / reusable"]].map(([v, l]) => (
          <Radio key={v} name="dated" checked={(dated ?? "") === v} onChange={() => setOne("dated", v)} label={l} />
        ))}
        <label className="mt-2 flex items-center gap-2 text-sm">
          <input type="checkbox" className="h-4 w-4 accent-[hsl(var(--primary))]" checked={hyperlinked} onChange={(e) => setOne("linked", e.target.checked ? "1" : "")} />
          Hyperlinked tabs only
        </label>
      </FilterGroup>
      <FilterGroup title="Price">
        {PRICE_STEPS.map((s) => <Radio key={s.v} name="price" checked={maxPrice === s.v && !free} onChange={() => update((p) => { p.delete("free"); if (s.v) p.set("max", s.v); else p.delete("max"); })} label={s.label} />)}
        <Radio name="price" checked={free} onChange={() => update((p) => { p.delete("max"); p.set("free", "1"); })} label="Free" />
      </FilterGroup>
      <FilterGroup title="Rating">
        {[0, 4, 4.5].map((r) => (
          <Radio key={r} name="rating" checked={(minRating ?? 0) === r} onChange={() => setOne("rating", r ? String(r) : "")}
            label={r ? <span className="flex items-center gap-1"><Stars value={r} size={12} /> & up</span> : "Any rating"} />
        ))}
      </FilterGroup>
    </div>
  );

  return (
    <>
      <Seo
        title={category ? `${category.name} — Hyperlinked Digital ${category.name} for iPad & Android` : q ? `${q} — Digital Planners` : "Shop Digital Planners, Journals & Templates"}
        description={category ? category.intro : `Browse ${total || "hundreds of"} digital planners, journals, stickers and templates from independent creators. Instant download.`}
        path={path}
        noindex={!!q && !category}
        jsonLd={[
          breadcrumbLd([{ name: "Home", path: "/" }, ...(category ? [{ name: category.name, path }] : [{ name: "Search", path: "/search" }])]),
          {
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            name: title,
            url: `${SITE_URL}${path}`,
            mainEntity: {
              "@type": "ItemList",
              itemListElement: (query.data?.items ?? []).slice(0, 12).map((p, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITE_URL}/listing/${p.slug}`, name: p.title })),
            },
          },
        ]}
      />
      <div className="container py-8">
        <nav aria-label="Breadcrumb" className="mb-3 text-xs text-muted-foreground">
          <Link to="/" className="hover:underline">Home</Link> <span aria-hidden>/</span> {category ? category.name : "Search"}
        </nav>
        <header className="mb-6 max-w-3xl">
          <h1 className="text-3xl font-semibold md:text-4xl">{title}</h1>
          {category && <p className="mt-2 text-muted-foreground">{category.intro}</p>}
        </header>

        <div className="mb-6 flex flex-wrap items-center gap-3 border-b pb-4">
          <Button variant="soft" size="sm" className="lg:hidden" onClick={() => setFiltersOpen(true)}>
            <SlidersHorizontal /> Filters {activeCount > 0 && <span className="rounded-full bg-primary px-1.5 text-[11px] text-primary-foreground">{activeCount}</span>}
          </Button>
          <p className="text-sm text-muted-foreground" aria-live="polite">{query.isLoading ? "Searching…" : `${total.toLocaleString()} results`}</p>
          {activeCount > 0 && (
            <button onClick={() => update((p) => ["by", "app", "dated", "max", "free", "linked", "rating"].forEach((k) => p.delete(k)))} className="text-sm font-semibold underline underline-offset-4">Clear filters</button>
          )}
          <label className="ml-auto flex items-center gap-2 text-sm">
            <span className="hidden sm:inline">Sort by</span>
            <select value={sort} onChange={(e) => setOne("sort", e.target.value === "relevance" ? "" : e.target.value)} className="h-9 rounded-full border bg-card px-3 text-sm font-semibold">
              {SORTS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
          </label>
        </div>

        <div className="grid gap-10 lg:grid-cols-[240px_1fr]">
          <aside className="hidden lg:block" aria-label="Filters">{filters}</aside>
          <div>
            {!query.isLoading && total === 0 ? (
              <EmptyState title="No matches yet">
                Try fewer filters or a broader search, like “planner” or “stickers”.
              </EmptyState>
            ) : (
              <ProductGrid products={query.data?.items ?? []} loading={query.isLoading} />
            )}
            {pages > 1 && (
              <nav className="mt-12 flex items-center justify-center gap-2" aria-label="Pagination">
                {Array.from({ length: Math.min(pages, 10) }, (_, i) => i + 1).map((n) => (
                  <button key={n} onClick={() => { const p = new URLSearchParams(params); p.set("page", String(n)); setParams(p); window.scrollTo({ top: 0 }); }}
                    aria-current={n === page ? "page" : undefined}
                    className={cn("h-10 w-10 rounded-full text-sm font-semibold", n === page ? "bg-foreground text-background" : "hover:bg-muted")}>{n}</button>
                ))}
              </nav>
            )}
          </div>
        </div>
      </div>

      {filtersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Filters">
          <div className="absolute inset-0 bg-black/40" onClick={() => setFiltersOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-[86%] max-w-sm overflow-y-auto bg-background p-6 shadow-2xl animate-in slide-in-from-left">
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-2xl font-semibold">Filters</h2>
              <button onClick={() => setFiltersOpen(false)} aria-label="Close filters" className="grid h-10 w-10 place-items-center rounded-full hover:bg-muted"><X /></button>
            </div>
            {filters}
            <Button className="mt-8 w-full" onClick={() => setFiltersOpen(false)}>Show {total} results</Button>
          </div>
        </div>
      )}
    </>
  );
}

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-3 text-sm font-bold">{title}</legend>
      <div className="space-y-1.5">{children}</div>
    </fieldset>
  );
}

function Radio({ name, checked, onChange, label }: { name: string; checked: boolean; onChange: () => void; label: React.ReactNode }) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-sm">
      <input type="radio" name={name} checked={checked} onChange={onChange} className="h-4 w-4 accent-[hsl(var(--primary))]" />
      {label}
    </label>
  );
}
