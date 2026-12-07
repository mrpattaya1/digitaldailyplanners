-- =====================================================================
-- Digital Daily Planners — initial schema
-- Marketplace for digital planners: shops, listings, private file
-- delivery, orders (Stripe Connect destination charges), reviews,
-- favorites and tiered seller plans.
-- Every table has Row Level Security enabled. Writes that involve
-- money (orders, plan changes, Stripe IDs) happen ONLY through Edge
-- Functions using the service role key.
-- =====================================================================

create extension if not exists pg_trgm;

-- ---------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ---------------------------------------------------------------------
-- Plans (seller tiers) — read-only to clients
-- ---------------------------------------------------------------------
create table public.plans (
  id text primary key check (id in ('free','pro','studio')),
  name text not null,
  price_monthly_cents integer not null check (price_monthly_cents >= 0),
  commission_bps integer not null check (commission_bps between 0 and 3000), -- 1000 = 10%
  max_listings integer,             -- null = unlimited
  max_file_mb integer not null,
  sort_order integer not null default 0,
  features jsonb not null default '[]'::jsonb
);

insert into public.plans (id, name, price_monthly_cents, commission_bps, max_listings, max_file_mb, sort_order, features) values
  ('free',   'Starter', 0,    1000, 10,   100,  1, '["Up to 10 listings","10% platform fee per sale","100 MB per file","Your own shop page","Instant secure delivery"]'),
  ('pro',    'Pro',     1200, 500,  100,  500,  2, '["Up to 100 listings","5% platform fee per sale","500 MB per file","Sales analytics","Featured-shop eligibility","Priority support"]'),
  ('studio', 'Studio',  2900, 0,    null, 2000, 3, '["Unlimited listings","0% platform fee","2 GB per file","Advanced analytics","Homepage spotlight rotation","Early access to new features"]');

-- ---------------------------------------------------------------------
-- Profiles (one per auth user)
-- ---------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 60),
  avatar_url text check (avatar_url is null or avatar_url ~ '^https://'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger profiles_updated before update on public.profiles for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, left(coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)), 60));
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------
-- Shops (public storefront data only)
-- ---------------------------------------------------------------------
create table public.shops (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references auth.users(id) on delete cascade,
  slug text not null unique check (slug ~ '^[a-z0-9]([a-z0-9-]{1,38}[a-z0-9])$'),
  name text not null check (char_length(name) between 2 and 60),
  tagline text check (char_length(tagline) <= 120),
  description text check (char_length(description) <= 4000),
  logo_url text check (logo_url is null or logo_url ~ '^https://'),
  banner_url text check (banner_url is null or banner_url ~ '^https://'),
  plan_id text not null default 'free' references public.plans(id),
  payouts_enabled boolean not null default false,  -- set by Edge Function from Stripe
  rating_avg numeric(3,2) not null default 0,
  rating_count integer not null default 0,
  sales_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger shops_updated before update on public.shops for each row execute function public.set_updated_at();

-- Owners may edit storefront fields but never plan/payout/stats columns.
create or replace function public.guard_shop_columns()
returns trigger language plpgsql as $$
begin
  if current_user in ('anon','authenticated') then
    new.plan_id := old.plan_id;
    new.payouts_enabled := old.payouts_enabled;
    new.rating_avg := old.rating_avg;
    new.rating_count := old.rating_count;
    new.sales_count := old.sales_count;
    new.owner_id := old.owner_id;
  end if;
  return new;
end $$;
create trigger shops_guard before update on public.shops for each row execute function public.guard_shop_columns();

create or replace function public.guard_shop_insert()
returns trigger language plpgsql as $$
begin
  if current_user in ('anon','authenticated') then
    new.plan_id := 'free';
    new.payouts_enabled := false;
    new.rating_avg := 0; new.rating_count := 0; new.sales_count := 0;
  end if;
  return new;
end $$;
create trigger shops_guard_insert before insert on public.shops for each row execute function public.guard_shop_insert();

-- Private billing data — owner can read, only service role writes.
create table public.shop_billing (
  shop_id uuid primary key references public.shops(id) on delete cascade,
  stripe_account_id text unique,
  stripe_customer_id text unique,
  stripe_subscription_id text unique,
  subscription_status text,
  current_period_end timestamptz,
  updated_at timestamptz not null default now()
);

create or replace function public.immutable_join(arr text[])
returns text language sql immutable parallel safe as $$ select coalesce(array_to_string(arr, ' '), '') $$;

-- ---------------------------------------------------------------------
-- Products (listings)
-- ---------------------------------------------------------------------
create table public.products (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  slug text not null unique check (slug ~ '^[a-z0-9-]{3,100}$'),
  title text not null check (char_length(title) between 5 and 140),
  description text not null default '' check (char_length(description) <= 10000),
  price_cents integer not null check (price_cents = 0 or price_cents between 100 and 50000), -- free, or $1–$500
  currency text not null default 'usd' check (currency = 'usd'),
  category text not null check (category in ('digital-planners','daily-planners','weekly-planners','budget-planners','journals','notion-templates','canva-templates','stickers','notebooks','student-planners','wellness-planners','bundles')),
  compatible_apps text[] not null default '{}',
  formats text[] not null default '{}',
  planner_year integer check (planner_year is null or planner_year between 2024 and 2035),
  dated boolean not null default false,
  week_start text check (week_start in ('monday','sunday','both')),
  orientation text check (orientation in ('portrait','landscape','both')),
  hyperlinked boolean not null default true,
  page_count integer check (page_count is null or page_count between 1 and 20000),
  tags text[] not null default '{}' check (cardinality(tags) <= 13),
  cover_url text check (cover_url is null or cover_url ~ '^https://'),
  preview_urls text[] not null default '{}' check (cardinality(preview_urls) <= 10),
  status text not null default 'draft' check (status in ('draft','published','archived')),
  rating_avg numeric(3,2) not null default 0,
  rating_count integer not null default 0,
  sales_count integer not null default 0,
  favorites_count integer not null default 0,
  search tsvector generated always as (
    setweight(to_tsvector('english', coalesce(title,'')), 'A') ||
    setweight(to_tsvector('english', public.immutable_join(tags)), 'B') ||
    setweight(to_tsvector('english', public.immutable_join(compatible_apps)), 'B') ||
    setweight(to_tsvector('english', coalesce(description,'')), 'C')
  ) stored,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index products_search_idx on public.products using gin (search);
create index products_title_trgm on public.products using gin (title gin_trgm_ops);
create index products_shop_idx on public.products (shop_id);
create index products_cat_idx on public.products (category) where status = 'published';
create index products_apps_idx on public.products using gin (compatible_apps);
create trigger products_updated before update on public.products for each row execute function public.set_updated_at();

-- Protect counters + enforce plan listing limits on publish.
-- SECURITY INVOKER on purpose: current_user tells us whether a client or a
-- trusted internal function (ratings/favorites refresh) is writing.
create or replace function public.guard_product()
returns trigger language plpgsql set search_path = '' as $$
declare
  v_limit integer;
  v_count integer;
begin
  if current_user in ('anon','authenticated') then
    if tg_op = 'UPDATE' then
      new.rating_avg := old.rating_avg; new.rating_count := old.rating_count;
      new.sales_count := old.sales_count; new.favorites_count := old.favorites_count;
      new.shop_id := old.shop_id;
    else
      new.rating_avg := 0; new.rating_count := 0; new.sales_count := 0; new.favorites_count := 0;
    end if;
  end if;

  if new.status = 'published' and (tg_op = 'INSERT' or old.status is distinct from 'published') then
    new.published_at := coalesce(new.published_at, now());
    select p.max_listings into v_limit
      from public.shops s join public.plans p on p.id = s.plan_id where s.id = new.shop_id;
    if v_limit is not null then
      select count(*) into v_count from public.products
        where shop_id = new.shop_id and status = 'published' and id <> new.id;
      if v_count >= v_limit then
        raise exception 'LISTING_LIMIT: your plan allows % published listings. Upgrade to publish more.', v_limit
          using errcode = 'P0001';
      end if;
    end if;
  end if;
  return new;
end $$;
create trigger products_guard before insert or update on public.products for each row execute function public.guard_product();

-- Deliverables. NEVER publicly readable. Buyers receive signed URLs from the
-- get-downloads Edge Function after a paid order is verified.
create table public.product_files (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  kind text not null check (kind in ('file','link')),
  storage_path text,       -- for kind=file, path inside the private 'product-files' bucket
  external_url text check (external_url is null or external_url ~ '^https://'), -- for kind=link (Notion/Canva template links)
  label text not null check (char_length(label) between 1 and 120),
  size_bytes bigint check (size_bytes is null or size_bytes >= 0),
  created_at timestamptz not null default now(),
  check ((kind = 'file' and storage_path is not null and external_url is null) or (kind = 'link' and external_url is not null and storage_path is null))
);
create index product_files_product_idx on public.product_files (product_id);

-- ---------------------------------------------------------------------
-- Orders — written ONLY by Edge Functions (service role)
-- ---------------------------------------------------------------------
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  buyer_id uuid not null references auth.users(id) on delete restrict,
  product_id uuid not null references public.products(id) on delete restrict,
  shop_id uuid not null references public.shops(id) on delete restrict,
  amount_cents integer not null check (amount_cents >= 0),
  platform_fee_cents integer not null check (platform_fee_cents >= 0),
  currency text not null default 'usd',
  status text not null default 'pending' check (status in ('pending','paid','refunded','failed')),
  stripe_checkout_session_id text unique,
  stripe_payment_intent_id text unique,
  product_title text not null,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);
create index orders_buyer_idx on public.orders (buyer_id);
create index orders_shop_idx on public.orders (shop_id, status);
create unique index orders_one_paid_per_buyer on public.orders (buyer_id, product_id) where status = 'paid';

-- Stripe webhook idempotency
create table public.stripe_events (
  id text primary key,
  type text not null,
  received_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Reviews — verified buyers only
-- ---------------------------------------------------------------------
create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  buyer_id uuid not null references auth.users(id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  body text not null default '' check (char_length(body) <= 2000),
  reviewer_name text not null default 'Verified buyer',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (product_id, buyer_id)
);
create index reviews_product_idx on public.reviews (product_id, created_at desc);
create trigger reviews_updated before update on public.reviews for each row execute function public.set_updated_at();

create or replace function public.has_purchased(p_product uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.orders
    where buyer_id = auth.uid() and product_id = p_product and status = 'paid'
  );
$$;

create or replace function public.set_reviewer_name()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.buyer_id := auth.uid();
  select coalesce(nullif(split_part(display_name, ' ', 1), ''), 'Verified buyer')
    into new.reviewer_name from public.profiles where id = auth.uid();
  new.reviewer_name := coalesce(new.reviewer_name, 'Verified buyer');
  return new;
end $$;
create trigger reviews_name before insert on public.reviews for each row execute function public.set_reviewer_name();

create or replace function public.refresh_ratings()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_product uuid := coalesce(new.product_id, old.product_id);
  v_shop uuid;
begin
  update public.products p set
    rating_avg = coalesce((select round(avg(rating)::numeric, 2) from public.reviews where product_id = v_product), 0),
    rating_count = (select count(*) from public.reviews where product_id = v_product)
  where p.id = v_product
  returning shop_id into v_shop;

  update public.shops s set
    rating_avg = coalesce((select round(avg(r.rating)::numeric, 2) from public.reviews r join public.products p on p.id = r.product_id where p.shop_id = v_shop), 0),
    rating_count = (select count(*) from public.reviews r join public.products p on p.id = r.product_id where p.shop_id = v_shop)
  where s.id = v_shop;
  return null;
end $$;
create trigger reviews_ratings after insert or update or delete on public.reviews for each row execute function public.refresh_ratings();

-- ---------------------------------------------------------------------
-- Favorites
-- ---------------------------------------------------------------------
create table public.favorites (
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, product_id)
);

create or replace function public.refresh_favorites_count()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_product uuid := coalesce(new.product_id, old.product_id);
begin
  update public.products set favorites_count = (select count(*) from public.favorites where product_id = v_product)
  where id = v_product;
  return null;
end $$;
create trigger favorites_count after insert or delete on public.favorites for each row execute function public.refresh_favorites_count();

-- ---------------------------------------------------------------------
-- Ownership helper
-- ---------------------------------------------------------------------
create or replace function public.owns_shop(p_shop uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.shops where id = p_shop and owner_id = auth.uid());
$$;

create or replace function public.owns_product(p_product uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.products p join public.shops s on s.id = p.shop_id
    where p.id = p_product and s.owner_id = auth.uid()
  );
$$;

-- Text variant for storage paths (never throws on non-uuid folder names)
create or replace function public.owns_shop_path(p_folder text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.shops where id::text = p_folder and owner_id = auth.uid());
$$;

-- ---------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------
alter table public.plans enable row level security;
alter table public.profiles enable row level security;
alter table public.shops enable row level security;
alter table public.shop_billing enable row level security;
alter table public.products enable row level security;
alter table public.product_files enable row level security;
alter table public.orders enable row level security;
alter table public.stripe_events enable row level security;
alter table public.reviews enable row level security;
alter table public.favorites enable row level security;

create policy "plans readable" on public.plans for select using (true);

create policy "profiles self read" on public.profiles for select to authenticated using (id = auth.uid());
create policy "profiles self update" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy "shops public read" on public.shops for select using (true);
create policy "shops owner insert" on public.shops for insert to authenticated with check (owner_id = auth.uid());
create policy "shops owner update" on public.shops for update to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());

create policy "billing owner read" on public.shop_billing for select to authenticated using (public.owns_shop(shop_id));
-- no insert/update/delete policies: service role only

create policy "products public read published" on public.products for select
  using (status = 'published' or public.owns_shop(shop_id));
create policy "products owner insert" on public.products for insert to authenticated with check (public.owns_shop(shop_id));
create policy "products owner update" on public.products for update to authenticated using (public.owns_shop(shop_id)) with check (public.owns_shop(shop_id));
create policy "products owner delete" on public.products for delete to authenticated
  using (public.owns_shop(shop_id) and not exists (select 1 from public.orders o where o.product_id = products.id));

create policy "files owner read" on public.product_files for select to authenticated using (public.owns_product(product_id));
create policy "files owner insert" on public.product_files for insert to authenticated with check (
  public.owns_product(product_id)
  and (storage_path is null or split_part(storage_path, '/', 1) = (select shop_id::text from public.products where id = product_id))
);
create policy "files owner update" on public.product_files for update to authenticated using (public.owns_product(product_id)) with check (public.owns_product(product_id));
create policy "files owner delete" on public.product_files for delete to authenticated using (public.owns_product(product_id));

create policy "orders buyer read" on public.orders for select to authenticated using (buyer_id = auth.uid());
create policy "orders seller read" on public.orders for select to authenticated using (public.owns_shop(shop_id));
-- orders + stripe_events: no client write policies (service role only)

create policy "reviews public read" on public.reviews for select using (true);
create policy "reviews verified insert" on public.reviews for insert to authenticated
  with check (buyer_id = auth.uid() and public.has_purchased(product_id));
create policy "reviews own update" on public.reviews for update to authenticated using (buyer_id = auth.uid()) with check (buyer_id = auth.uid());
create policy "reviews own delete" on public.reviews for delete to authenticated using (buyer_id = auth.uid());

create policy "favorites own read" on public.favorites for select to authenticated using (user_id = auth.uid());
create policy "favorites own insert" on public.favorites for insert to authenticated with check (user_id = auth.uid());
create policy "favorites own delete" on public.favorites for delete to authenticated using (user_id = auth.uid());

-- Column-level hardening: reviewers' user ids are not needed publicly.
revoke select on public.reviews from anon;
grant select (id, product_id, rating, body, reviewer_name, created_at) on public.reviews to anon;

-- ---------------------------------------------------------------------
-- Seller analytics (owner only)
-- ---------------------------------------------------------------------
create or replace function public.seller_stats()
returns table (revenue_cents bigint, fees_cents bigint, orders_count bigint, last30_revenue_cents bigint, listings_published bigint)
language sql stable security definer set search_path = '' as $$
  with s as (select id from public.shops where owner_id = auth.uid())
  select
    coalesce(sum(o.amount_cents) filter (where o.status = 'paid'), 0),
    coalesce(sum(o.platform_fee_cents) filter (where o.status = 'paid'), 0),
    count(*) filter (where o.status = 'paid'),
    coalesce(sum(o.amount_cents) filter (where o.status = 'paid' and o.paid_at > now() - interval '30 days'), 0),
    (select count(*) from public.products p where p.shop_id = (select id from s) and p.status = 'published')
  from public.orders o where o.shop_id = (select id from s);
$$;

-- ---------------------------------------------------------------------
-- Storage buckets + policies
-- Path convention: <shop_id>/<product_id>/<random>-<filename>
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('product-files', 'product-files', false, 2147483648, array[
    'application/pdf','application/zip','application/x-zip-compressed','image/png','image/jpeg','image/webp',
    'application/octet-stream'  -- .goodnotes / .nbn / .nsbx app-specific notebooks
  ]),
  ('product-images', 'product-images', true, 10485760, array['image/png','image/jpeg','image/webp','image/avif']),
  ('shop-assets', 'shop-assets', true, 5242880, array['image/png','image/jpeg','image/webp','image/avif'])
on conflict (id) do nothing;

create policy "product-files owner read" on storage.objects for select to authenticated
  using (bucket_id = 'product-files' and public.owns_shop_path((storage.foldername(name))[1]));
create policy "product-files owner upload" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'product-files'
    and public.owns_shop_path((storage.foldername(name))[1])
    and lower(storage.extension(name)) in ('pdf','zip','png','jpg','jpeg','webp','goodnotes','nbn','nsbx')
  );
create policy "product-files owner delete" on storage.objects for delete to authenticated
  using (bucket_id = 'product-files' and public.owns_shop_path((storage.foldername(name))[1]));

create policy "images public read" on storage.objects for select
  using (bucket_id in ('product-images','shop-assets'));
create policy "images owner upload" on storage.objects for insert to authenticated
  with check (
    bucket_id in ('product-images','shop-assets')
    and public.owns_shop_path((storage.foldername(name))[1])
    and lower(storage.extension(name)) in ('png','jpg','jpeg','webp','avif')
  );
create policy "images owner update" on storage.objects for update to authenticated
  using (bucket_id in ('product-images','shop-assets') and public.owns_shop_path((storage.foldername(name))[1]));
create policy "images owner delete" on storage.objects for delete to authenticated
  using (bucket_id in ('product-images','shop-assets') and public.owns_shop_path((storage.foldername(name))[1]));
