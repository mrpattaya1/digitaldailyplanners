-- Official "Digital Daily Planners Originals" store.
-- Products from the official shop are sold by the platform itself: checkout
-- charges the platform account directly (no Connect transfer, no fee split).

alter table public.shops add column if not exists is_official boolean not null default false;
create unique index if not exists shops_one_official on public.shops (is_official) where is_official;

-- Clients can never grant themselves official status.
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
    new.is_official := old.is_official;
  end if;
  return new;
end $$;

create or replace function public.guard_shop_insert()
returns trigger language plpgsql as $$
begin
  if current_user in ('anon','authenticated') then
    new.plan_id := 'free';
    new.payouts_enabled := false;
    new.rating_avg := 0; new.rating_count := 0; new.sales_count := 0;
    new.is_official := false;
  end if;
  return new;
end $$;
