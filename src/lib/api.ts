// Data access layer. Uses Supabase when configured, otherwise sample data (demo mode).
import { isDemo, supabase } from "@/integrations/supabase/client";
import type { Order, Plan, Product, ProductFile, Review, Shop } from "@/integrations/supabase/types";
import { DEMO_PLANS, DEMO_PRODUCTS, DEMO_SHOPS, demoReviews } from "@/data/demo";
import type { SortId } from "@/data/catalog";

export const PRODUCT_COLS =
  "id, shop_id, slug, title, description, price_cents, currency, category, compatible_apps, formats, planner_year, dated, week_start, orientation, hyperlinked, page_count, tags, cover_url, preview_urls, status, rating_avg, rating_count, sales_count, favorites_count, published_at, created_at, shop:shops!inner(id, slug, name, rating_avg, rating_count, plan_id, is_official)";

export class DemoModeError extends Error {
  constructor() {
    super("This is a demo preview. Connect Supabase to enable accounts, uploads and checkout.");
  }
}

function db() {
  if (!supabase) throw new DemoModeError();
  return supabase;
}

// ------------------------------------------------------------------ Plans
export async function getPlans(): Promise<Plan[]> {
  if (isDemo) return DEMO_PLANS;
  const { data, error } = await db().from("plans").select("*").order("sort_order");
  if (error) throw error;
  return data as Plan[];
}

// ------------------------------------------------------------------ Search
export interface SearchParams {
  q?: string;
  category?: string;
  apps?: string[];
  dated?: "dated" | "undated";
  hyperlinked?: boolean;
  maxPrice?: number; // cents
  free?: boolean;
  minRating?: number;
  sort?: SortId;
  shopId?: string;
  seller?: "originals" | "creators";
  limit?: number;
  page?: number;
}

function sortDemo(items: Product[], sort: SortId = "relevance") {
  const s = [...items];
  switch (sort) {
    case "bestselling": return s.sort((a, b) => b.sales_count - a.sales_count);
    case "rating": return s.sort((a, b) => b.rating_avg - a.rating_avg || b.rating_count - a.rating_count);
    case "newest": return s.sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at));
    case "price-asc": return s.sort((a, b) => a.price_cents - b.price_cents);
    case "price-desc": return s.sort((a, b) => b.price_cents - a.price_cents);
    default: return s.sort((a, b) => b.rating_count * b.rating_avg - a.rating_count * a.rating_avg);
  }
}

export async function searchProducts(p: SearchParams): Promise<{ items: Product[]; total: number }> {
  const limit = p.limit ?? 24;
  const page = Math.max(1, p.page ?? 1);
  if (isDemo) {
    const words = (p.q ?? "").toLowerCase().split(/\s+/).filter(Boolean);
    let items = DEMO_PRODUCTS.filter((x) => {
      const hay = `${x.title} ${x.tags.join(" ")} ${x.compatible_apps.join(" ")} ${x.category} ${x.shop?.name}`.toLowerCase();
      if (words.length && !words.every((w) => hay.includes(w))) return false;
      if (p.category && x.category !== p.category) return false;
      if (p.apps?.length && !p.apps.some((a) => x.compatible_apps.includes(a))) return false;
      if (p.dated === "dated" && !x.dated) return false;
      if (p.dated === "undated" && x.dated) return false;
      if (p.hyperlinked && !x.hyperlinked) return false;
      if (p.free && x.price_cents !== 0) return false;
      if (p.maxPrice != null && x.price_cents > p.maxPrice) return false;
      if (p.minRating && x.rating_avg < p.minRating) return false;
      if (p.shopId && x.shop_id !== p.shopId) return false;
      if (p.seller === "originals" && !x.shop?.is_official) return false;
      if (p.seller === "creators" && x.shop?.is_official) return false;
      return true;
    });
    items = sortDemo(items, p.sort);
    return { items: items.slice((page - 1) * limit, page * limit), total: items.length };
  }

  let query = db().from("products").select(PRODUCT_COLS, { count: "exact" }).eq("status", "published");
  if (p.q?.trim()) query = query.textSearch("search", p.q.trim().slice(0, 100), { type: "websearch", config: "english" });
  if (p.category) query = query.eq("category", p.category);
  if (p.apps?.length) query = query.overlaps("compatible_apps", p.apps);
  if (p.dated) query = query.eq("dated", p.dated === "dated");
  if (p.hyperlinked) query = query.eq("hyperlinked", true);
  if (p.free) query = query.eq("price_cents", 0);
  if (p.maxPrice != null) query = query.lte("price_cents", p.maxPrice);
  if (p.minRating) query = query.gte("rating_avg", p.minRating);
  if (p.shopId) query = query.eq("shop_id", p.shopId);
  if (p.seller) query = query.eq("shop.is_official", p.seller === "originals");
  switch (p.sort) {
    case "bestselling": query = query.order("sales_count", { ascending: false }); break;
    case "rating": query = query.order("rating_avg", { ascending: false }).order("rating_count", { ascending: false }); break;
    case "newest": query = query.order("published_at", { ascending: false }); break;
    case "price-asc": query = query.order("price_cents", { ascending: true }); break;
    case "price-desc": query = query.order("price_cents", { ascending: false }); break;
    default: query = query.order("sales_count", { ascending: false }).order("rating_avg", { ascending: false });
  }
  const { data, error, count } = await query.range((page - 1) * limit, page * limit - 1);
  if (error) throw error;
  return { items: (data ?? []) as unknown as Product[], total: count ?? 0 };
}

// ------------------------------------------------------------------ Products / shops / reviews
export async function getProduct(slug: string): Promise<Product | null> {
  if (isDemo) return DEMO_PRODUCTS.find((p) => p.slug === slug) ?? null;
  const { data, error } = await db().from("products").select(PRODUCT_COLS).eq("slug", slug).maybeSingle();
  if (error) throw error;
  return data as unknown as Product | null;
}

export async function getProductsByIds(ids: string[]): Promise<Product[]> {
  if (!ids.length) return [];
  if (isDemo) return DEMO_PRODUCTS.filter((p) => ids.includes(p.id));
  const { data, error } = await db().from("products").select(PRODUCT_COLS).in("id", ids);
  if (error) throw error;
  return data as unknown as Product[];
}

export async function getShop(slug: string): Promise<Shop | null> {
  if (isDemo) return DEMO_SHOPS.find((s) => s.slug === slug) ?? null;
  const { data, error } = await db().from("shops").select("*").eq("slug", slug).maybeSingle();
  if (error) throw error;
  return data as Shop | null;
}

export async function getFeaturedShops(): Promise<Shop[]> {
  if (isDemo) return [...DEMO_SHOPS].sort((a, b) => b.sales_count - a.sales_count);
  const { data, error } = await db().from("shops").select("*").eq("is_official", false).order("sales_count", { ascending: false }).limit(6);
  if (error) throw error;
  return data as Shop[];
}

export async function getReviews(productId: string): Promise<Review[]> {
  if (isDemo) return demoReviews(productId);
  const { data, error } = await db()
    .from("reviews")
    .select("id, product_id, rating, body, reviewer_name, created_at")
    .eq("product_id", productId)
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) throw error;
  return data as Review[];
}

export async function submitReview(productId: string, rating: number, body: string) {
  const { error } = await db()
    .from("reviews")
    .upsert({ product_id: productId, rating, body: body.slice(0, 2000) }, { onConflict: "product_id,buyer_id" });
  if (error) throw new Error(error.message.includes("row-level security") ? "Only verified buyers can review this item." : error.message);
}

// ------------------------------------------------------------------ Favorites
const FAV_KEY = "ddp:favorites";
function demoFavs(): string[] {
  try { return JSON.parse(localStorage.getItem(FAV_KEY) ?? "[]"); } catch { return []; }
}

export async function getFavoriteIds(userId?: string): Promise<string[]> {
  if (isDemo || !userId) return isDemo ? demoFavs() : [];
  const { data, error } = await db().from("favorites").select("product_id").eq("user_id", userId);
  if (error) throw error;
  return data.map((r) => r.product_id as string);
}

export async function setFavorite(userId: string | undefined, productId: string, on: boolean) {
  if (isDemo) {
    const s = new Set(demoFavs());
    if (on) s.add(productId); else s.delete(productId);
    try { localStorage.setItem(FAV_KEY, JSON.stringify([...s])); } catch { /* storage unavailable */ }
    return;
  }
  if (!userId) throw new Error("Sign in to save favorites.");
  const q = on
    ? db().from("favorites").insert({ user_id: userId, product_id: productId })
    : db().from("favorites").delete().eq("user_id", userId).eq("product_id", productId);
  const { error } = await q;
  if (error && error.code !== "23505") throw error;
}

// ------------------------------------------------------------------ Buyer library
export async function getPurchases(userId: string): Promise<(Order & { product: Product | null })[]> {
  const { data, error } = await db()
    .from("orders")
    .select("*")
    .eq("buyer_id", userId)
    .in("status", ["paid", "refunded"])
    .order("created_at", { ascending: false });
  if (error) throw error;
  const products = await getProductsByIds([...new Set(data.map((o) => o.product_id as string))]);
  return (data as Order[]).map((o) => ({ ...o, product: products.find((p) => p.id === o.product_id) ?? null }));
}

// ------------------------------------------------------------------ Seller
export async function getMyShop(userId: string): Promise<Shop | null> {
  const { data, error } = await db().from("shops").select("*").eq("owner_id", userId).maybeSingle();
  if (error) throw error;
  return data as Shop | null;
}

export async function saveShop(userId: string, values: Partial<Shop> & { name: string; slug: string }, existing?: Shop | null) {
  const payload = {
    name: values.name.trim(),
    slug: values.slug,
    tagline: values.tagline?.trim() || null,
    description: values.description?.trim() || null,
    logo_url: values.logo_url || null,
    banner_url: values.banner_url || null,
  };
  const q = existing
    ? db().from("shops").update(payload).eq("id", existing.id).select("*").single()
    : db().from("shops").insert({ ...payload, owner_id: userId }).select("*").single();
  const { data, error } = await q;
  if (error) throw new Error(error.code === "23505" ? "That shop URL is taken. Try another." : error.message);
  return data as Shop;
}

export async function getMyProducts(shopId: string): Promise<Product[]> {
  const { data, error } = await db().from("products").select(PRODUCT_COLS).eq("shop_id", shopId).order("created_at", { ascending: false });
  if (error) throw error;
  return data as unknown as Product[];
}

export async function getMyProduct(id: string): Promise<{ product: Product; files: ProductFile[] }> {
  const { data, error } = await db().from("products").select(PRODUCT_COLS).eq("id", id).single();
  if (error) throw error;
  const { data: files, error: fe } = await db().from("product_files").select("*").eq("product_id", id).order("created_at");
  if (fe) throw fe;
  return { product: data as unknown as Product, files: files as ProductFile[] };
}

export type ProductInput = Pick<Product,
  "title" | "description" | "price_cents" | "category" | "compatible_apps" | "formats" | "planner_year" | "dated" |
  "week_start" | "orientation" | "hyperlinked" | "page_count" | "tags" | "cover_url" | "preview_urls" | "status" | "slug">;

export async function saveProduct(shopId: string, input: ProductInput, id?: string): Promise<Product> {
  const q = id
    ? db().from("products").update(input).eq("id", id).select(PRODUCT_COLS).single()
    : db().from("products").insert({ ...input, shop_id: shopId }).select(PRODUCT_COLS).single();
  const { data, error } = await q;
  if (error) {
    if (error.message.includes("LISTING_LIMIT")) throw new Error(error.message.replace("LISTING_LIMIT: ", ""));
    if (error.code === "23505") throw new Error("That listing URL already exists. Change the title slightly.");
    throw new Error(error.message);
  }
  return data as unknown as Product;
}

export async function deleteProduct(id: string) {
  const { error } = await db().from("products").delete().eq("id", id);
  if (error) throw error;
}

export async function getSellerOrders(shopId: string): Promise<Order[]> {
  const { data, error } = await db().from("orders").select("*").eq("shop_id", shopId).neq("status", "pending").order("created_at", { ascending: false }).limit(100);
  if (error) throw error;
  return data as Order[];
}

export async function getSellerStats() {
  const { data, error } = await db().rpc("seller_stats");
  if (error) throw error;
  const r = (Array.isArray(data) ? data[0] : data) ?? {};
  return {
    revenue_cents: Number(r.revenue_cents ?? 0),
    fees_cents: Number(r.fees_cents ?? 0),
    orders_count: Number(r.orders_count ?? 0),
    last30_revenue_cents: Number(r.last30_revenue_cents ?? 0),
    listings_published: Number(r.listings_published ?? 0),
  };
}

export async function getMyBilling(shopId: string) {
  const { data } = await db().from("shop_billing").select("stripe_account_id, subscription_status, current_period_end").eq("shop_id", shopId).maybeSingle();
  return data as { stripe_account_id: string | null; subscription_status: string | null; current_period_end: string | null } | null;
}

// ------------------------------------------------------------------ Uploads
function safeName(name: string) {
  const dot = name.lastIndexOf(".");
  const base = (dot > 0 ? name.slice(0, dot) : name).replace(/[^a-zA-Z0-9-_ ]/g, "").trim().replace(/\s+/g, "-").slice(0, 60) || "file";
  const ext = dot > 0 ? name.slice(dot + 1).toLowerCase().replace(/[^a-z0-9]/g, "") : "";
  return ext ? `${base}.${ext}` : base;
}

export async function uploadImage(shopId: string, file: File, bucket: "product-images" | "shop-assets" = "product-images") {
  const path = `${shopId}/${crypto.randomUUID()}-${safeName(file.name)}`;
  const { error } = await db().storage.from(bucket).upload(path, file, { cacheControl: "31536000", upsert: false, contentType: file.type });
  if (error) throw error;
  return db().storage.from(bucket).getPublicUrl(path).data.publicUrl;
}

export async function uploadDeliverable(shopId: string, productId: string, file: File, onProgress?: (pct: number) => void) {
  const path = `${shopId}/${productId}/${crypto.randomUUID()}-${safeName(file.name)}`;
  onProgress?.(5);
  const { error } = await db().storage.from("product-files").upload(path, file, {
    upsert: false,
    contentType: file.type || "application/octet-stream",
  });
  if (error) throw error;
  onProgress?.(90);
  const { data, error: e2 } = await db()
    .from("product_files")
    .insert({ product_id: productId, kind: "file", storage_path: path, label: file.name.slice(0, 120), size_bytes: file.size })
    .select("*")
    .single();
  if (e2) throw e2;
  onProgress?.(100);
  return data as ProductFile;
}

export async function addDeliveryLink(productId: string, url: string, label: string) {
  const { data, error } = await db().from("product_files").insert({ product_id: productId, kind: "link", external_url: url, label }).select("*").single();
  if (error) throw error;
  return data as ProductFile;
}

export async function removeDeliverable(f: ProductFile) {
  if (f.storage_path) await db().storage.from("product-files").remove([f.storage_path]);
  const { error } = await db().from("product_files").delete().eq("id", f.id);
  if (error) throw error;
}

// ------------------------------------------------------------------ Edge Functions
export async function callFunction<T = Record<string, unknown>>(name: string, body: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await db().functions.invoke(name, { body });
  if (error) {
    // Surface the server's friendly message when there is one.
    let msg = error.message;
    try {
      const ctx = (error as { context?: Response }).context;
      if (ctx && typeof ctx.json === "function") msg = (await ctx.json()).error ?? msg;
    } catch { /* ignore */ }
    throw new Error(msg);
  }
  return data as T;
}
