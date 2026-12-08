-- Explicit Data API privileges (new Supabase projects grant nothing by default).
-- Table privileges only open the door; Row Level Security policies still
-- decide which rows each user can see or change.

grant usage on schema public to anon, authenticated, service_role;

-- Service role (Edge Functions only — never exposed to browsers)
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

-- Public catalog
grant select on public.plans to anon, authenticated;
grant select on public.shops to anon, authenticated;
grant insert, update on public.shops to authenticated;
grant select on public.products to anon, authenticated;
grant insert, update, delete on public.products to authenticated;

-- Reviews: visitors see review text only (no buyer ids)
grant select (id, product_id, rating, body, reviewer_name, created_at) on public.reviews to anon;
grant select, insert, update, delete on public.reviews to authenticated;

-- Signed-in users only
grant select, update on public.profiles to authenticated;
grant select on public.shop_billing to authenticated;
grant select, insert, update, delete on public.product_files to authenticated;
grant select on public.orders to authenticated;
grant select, insert, delete on public.favorites to authenticated;
-- stripe_events: no client access at all

-- Helper functions used inside security policies and the dashboard
grant execute on function public.owns_shop(uuid) to anon, authenticated;
grant execute on function public.owns_product(uuid) to anon, authenticated;
grant execute on function public.owns_shop_path(text) to anon, authenticated;
grant execute on function public.has_purchased(uuid) to anon, authenticated;
grant execute on function public.immutable_join(text[]) to anon, authenticated;
grant execute on function public.seller_stats() to authenticated;
