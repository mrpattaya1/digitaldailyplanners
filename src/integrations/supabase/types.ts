export type PlanId = "free" | "pro" | "studio";

export interface Plan {
  id: PlanId;
  name: string;
  price_monthly_cents: number;
  commission_bps: number;
  max_listings: number | null;
  max_file_mb: number;
  sort_order: number;
  features: string[];
}

export interface Shop {
  id: string;
  owner_id: string;
  slug: string;
  name: string;
  tagline: string | null;
  description: string | null;
  logo_url: string | null;
  banner_url: string | null;
  plan_id: PlanId;
  payouts_enabled: boolean;
  is_official?: boolean;
  rating_avg: number;
  rating_count: number;
  sales_count: number;
  created_at: string;
}

export type ProductStatus = "draft" | "published" | "archived";

export interface Product {
  id: string;
  shop_id: string;
  slug: string;
  title: string;
  description: string;
  price_cents: number;
  currency: string;
  category: string;
  compatible_apps: string[];
  formats: string[];
  planner_year: number | null;
  dated: boolean;
  week_start: "monday" | "sunday" | "both" | null;
  orientation: "portrait" | "landscape" | "both" | null;
  hyperlinked: boolean;
  page_count: number | null;
  tags: string[];
  cover_url: string | null;
  preview_urls: string[];
  status: ProductStatus;
  rating_avg: number;
  rating_count: number;
  sales_count: number;
  favorites_count: number;
  published_at: string | null;
  created_at: string;
  shop?: Pick<Shop, "id" | "slug" | "name" | "rating_avg" | "rating_count" | "plan_id" | "is_official">;
}

export interface ProductFile {
  id: string;
  product_id: string;
  kind: "file" | "link";
  storage_path: string | null;
  external_url: string | null;
  label: string;
  size_bytes: number | null;
}

export interface Review {
  id: string;
  product_id: string;
  buyer_id?: string;
  rating: number;
  body: string;
  reviewer_name: string;
  created_at: string;
}

export interface Order {
  id: string;
  buyer_id: string;
  product_id: string;
  shop_id: string;
  amount_cents: number;
  platform_fee_cents: number;
  status: "pending" | "paid" | "refunded" | "failed";
  product_title: string;
  created_at: string;
  paid_at: string | null;
}
