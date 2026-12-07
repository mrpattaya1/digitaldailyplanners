\set ON_ERROR_STOP 0
insert into auth.users (id,email) values ('11111111-1111-1111-1111-111111111111','seller@x.com'),('22222222-2222-2222-2222-222222222222','buyer@x.com');
select count(*) as profiles_created from public.profiles;

-- act as seller
set role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111',false), set_config('request.jwt.claim.role','authenticated',false);
insert into public.shops (owner_id, slug, name, plan_id, payouts_enabled, sales_count) values ('11111111-1111-1111-1111-111111111111','paper-moon','Paper Moon','studio',true,999);
select 'T1 plan forced free' t, plan_id='free' and not payouts_enabled and sales_count=0 as pass from public.shops;
update public.shops set plan_id='studio', name='Paper Moon Co' ;
select 'T2 plan update blocked, name ok' t, plan_id='free' and name='Paper Moon Co' as pass from public.shops;
do $$ declare s uuid; begin select id into s from public.shops; for i in 1..10 loop insert into public.products (shop_id, slug, title, price_cents, category, status) values (s, 'planner-'||i, 'Test Planner '||i, 1200, 'digital-planners','published'); end loop; end $$;
insert into public.products (shop_id, slug, title, price_cents, category, status) select id,'planner-11','Test Planner 11',1200,'digital-planners','published' from public.shops;
select 'T3 11th publish blocked' t, count(*)=10 as pass from public.products;
insert into public.product_files (product_id, kind, storage_path, label) select p.id,'file', s.id||'/'||p.id||'/a.pdf','Planner PDF' from public.products p join public.shops s on s.id=p.shop_id where p.slug='planner-1';
insert into public.product_files (product_id, kind, storage_path, label) select p.id,'file', 'otherfolder/x/a.pdf','bad' from public.products p where p.slug='planner-2';
select 'T4 file path must be in own shop' t, count(*)=1 as pass from public.product_files;
insert into storage.objects (bucket_id,name) select 'product-files', id||'/p/file.pdf' from public.shops;
insert into storage.objects (bucket_id,name) select 'product-files', id||'/p/evil.exe' from public.shops;
select 'T5 storage ext allowlist' t, count(*)=1 as pass from storage.objects where bucket_id='product-files';
update public.products set sales_count=500, rating_avg=5 where slug='planner-1';
select 'T6 counters protected' t, sales_count=0 and rating_avg=0 as pass from public.products where slug='planner-1';

-- act as buyer
select set_config('request.jwt.claim.sub','22222222-2222-2222-2222-222222222222',false);
select 'T7 buyer cannot see files' t, count(*)=0 as pass from public.product_files;
select 'T8 buyer cannot read private storage' t, count(*)=0 as pass from storage.objects where bucket_id='product-files';
insert into storage.objects (bucket_id,name) select 'product-files', id||'/p/hack.pdf' from public.shops;
reset role; select 'T9 buyer cannot upload to seller folder' t, count(*)=1 as pass from storage.objects; set role authenticated;
insert into public.orders (buyer_id, product_id, shop_id, amount_cents, platform_fee_cents, product_title, status) select '22222222-2222-2222-2222-222222222222', p.id, p.shop_id, 0,0,'x','paid' from public.products p where slug='planner-1';
reset role; select 'T10 buyer cannot forge order' t, count(*)=0 as pass from public.orders; set role authenticated;
insert into public.reviews (product_id, rating, body) select id, 5, 'great' from public.products where slug='planner-1';
reset role; select 'T11 unverified review blocked' t, count(*)=0 as pass from public.reviews;
-- service role writes paid order
insert into public.orders (buyer_id, product_id, shop_id, amount_cents, platform_fee_cents, product_title, status) select '22222222-2222-2222-2222-222222222222', p.id, p.shop_id, 1200,120,p.title,'paid' from public.products p where slug='planner-1';
set role authenticated;
insert into public.reviews (product_id, buyer_id, rating, body) select id, '11111111-1111-1111-1111-111111111111', 4, 'lovely layout' from public.products where slug='planner-1';
reset role;
select 'T12 verified review ok + buyer_id forced + ratings' t, r.buyer_id='22222222-2222-2222-2222-222222222222' and p.rating_avg=4 and p.rating_count=1 as pass from public.reviews r join public.products p on p.id=r.product_id;
set role authenticated;
insert into public.favorites (user_id, product_id) select '22222222-2222-2222-2222-222222222222', id from public.products where slug='planner-3';
insert into public.favorites (user_id, product_id) select '11111111-1111-1111-1111-111111111111', id from public.products where slug='planner-4';
reset role; select 'T13 favorites own only + count' t, (select count(*) from public.favorites)=1 and (select favorites_count from public.products where slug='planner-3')=1 as pass;
set role anon; select set_config('request.jwt.claim.sub','',false);
select buyer_id from public.reviews;
select 'T14 anon sees published only' t, count(*)=10 as pass from public.products;
select 'T15 anon review cols ok' t, count(*)=1 as pass from (select id, rating, body from public.reviews) x;
select 'T16 anon no billing' t, count(*)=0 as pass from public.shop_billing;
reset role;
set role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111',false);
select 'T17 seller stats' t, revenue_cents=1200 and fees_cents=120 as pass from public.seller_stats();
select 'T18 seller sees order' t, count(*)=1 as pass from public.orders;
delete from public.products where slug='planner-1';
reset role; select 'T19 cannot delete sold product' t, count(*)=1 as pass from public.products where slug='planner-1';
