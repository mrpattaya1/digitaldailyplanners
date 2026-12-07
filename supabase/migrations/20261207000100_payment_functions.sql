-- Transactional helpers called ONLY by Edge Functions with the service role.

create or replace function public.mark_order_paid(p_order uuid, p_payment_intent text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_order public.orders%rowtype;
begin
  update public.orders
     set status = 'paid', paid_at = now(), stripe_payment_intent_id = coalesce(p_payment_intent, stripe_payment_intent_id)
   where id = p_order and status = 'pending'
   returning * into v_order;
  if not found then return false; end if;  -- already processed (idempotent)
  update public.products set sales_count = sales_count + 1 where id = v_order.product_id;
  update public.shops set sales_count = sales_count + 1 where id = v_order.shop_id;
  return true;
end $$;

create or replace function public.mark_order_refunded(p_payment_intent text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_order public.orders%rowtype;
begin
  update public.orders set status = 'refunded'
   where stripe_payment_intent_id = p_payment_intent and status = 'paid'
   returning * into v_order;
  if not found then return false; end if;
  update public.products set sales_count = greatest(sales_count - 1, 0) where id = v_order.product_id;
  update public.shops set sales_count = greatest(sales_count - 1, 0) where id = v_order.shop_id;
  return true;
end $$;

create or replace function public.apply_subscription(
  p_shop uuid, p_plan text, p_customer text, p_subscription text, p_status text, p_period_end timestamptz
) returns void language plpgsql security definer set search_path = '' as $$
begin
  insert into public.shop_billing (shop_id, stripe_customer_id, stripe_subscription_id, subscription_status, current_period_end, updated_at)
  values (p_shop, p_customer, p_subscription, p_status, p_period_end, now())
  on conflict (shop_id) do update set
    stripe_customer_id = coalesce(excluded.stripe_customer_id, public.shop_billing.stripe_customer_id),
    stripe_subscription_id = excluded.stripe_subscription_id,
    subscription_status = excluded.subscription_status,
    current_period_end = excluded.current_period_end,
    updated_at = now();
  update public.shops set plan_id = p_plan where id = p_shop;
end $$;

revoke execute on function public.mark_order_paid(uuid, text) from public, anon, authenticated;
revoke execute on function public.mark_order_refunded(text) from public, anon, authenticated;
revoke execute on function public.apply_subscription(uuid, text, text, text, text, timestamptz) from public, anon, authenticated;
grant execute on function public.mark_order_paid(uuid, text) to service_role;
grant execute on function public.mark_order_refunded(text) to service_role;
grant execute on function public.apply_subscription(uuid, text, text, text, text, timestamptz) to service_role;
