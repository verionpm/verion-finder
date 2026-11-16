-- OPTIONAL demonstration seed. Do not run this in production.
-- It is not part of the migration. Nothing in the app runs this file.
-- The rows are invented samples: they are not real sellers, listings,
-- warehouse measurements, or shopping-agent links.
--
-- Run it only in a development project, after 20261116185100_create_catalog.sql.
-- The script can be run more than once.

insert into public.sellers (id, platform, external_seller_id, name)
values
  ('11111111-1111-4111-8111-111111111111', 'demo', 'demo-seller-north', 'Demo Seller North'),
  ('11111111-1111-4111-8111-111111111112', 'demo', 'demo-seller-east', 'Demo Seller East')
on conflict (platform, external_seller_id) do nothing;

insert into public.products (
  id,
  seller_id,
  platform,
  external_item_id,
  raw_title_zh,
  translated_title_en,
  category,
  price_cny,
  cover_image_url,
  status,
  created_at
)
values
  (
    '22222222-2222-4222-8222-222222222201',
    '11111111-1111-4111-8111-111111111111',
    'demo',
    'demo-item-hoodie-01',
    '演示卫衣 01',
    'Demo Hoodie 01',
    'hoodies',
    168,
    null,
    'published',
    '2026-01-02T00:00:00Z'
  ),
  (
    '22222222-2222-4222-8222-222222222202',
    '11111111-1111-4111-8111-111111111112',
    'demo',
    'demo-item-sneaker-01',
    '演示运动鞋 01',
    'Demo Sneaker 01',
    'sneakers',
    289,
    null,
    'published',
    '2026-01-03T00:00:00Z'
  ),
  (
    '22222222-2222-4222-8222-222222222203',
    '11111111-1111-4111-8111-111111111111',
    'demo',
    'demo-item-jacket-01',
    '演示外套 01',
    'Demo Jacket 01',
    'jackets',
    420,
    null,
    'published',
    '2026-01-04T00:00:00Z'
  ),
  (
    '22222222-2222-4222-8222-222222222204',
    '11111111-1111-4111-8111-111111111112',
    'demo',
    'demo-item-accessory-01',
    '演示配饰 01',
    'Demo Accessory 01',
    'accessories',
    79,
    null,
    'published',
    '2026-01-05T00:00:00Z'
  )
on conflict (platform, external_item_id) do nothing;

insert into public.product_variants (id, product_id, size, color, sku_identifier)
values
  ('33333333-3333-4333-8333-333333333301', '22222222-2222-4222-8222-222222222201', 'M', 'Black', 'demo-sku-hoodie-m-black'),
  ('33333333-3333-4333-8333-333333333302', '22222222-2222-4222-8222-222222222201', 'L', 'Grey', 'demo-sku-hoodie-l-grey'),
  ('33333333-3333-4333-8333-333333333303', '22222222-2222-4222-8222-222222222202', '42', 'White', 'demo-sku-sneaker-42-white'),
  ('33333333-3333-4333-8333-333333333304', '22222222-2222-4222-8222-222222222203', 'L', 'Black', 'demo-sku-jacket-l-black'),
  ('33333333-3333-4333-8333-333333333305', '22222222-2222-4222-8222-222222222204', 'One size', 'Black', 'demo-sku-accessory-os-black')
on conflict (id) do nothing;

insert into public.qc_batches (
  id,
  product_id,
  variant_id,
  source_agent,
  weight_grams,
  inspected_at,
  source_reference
)
values
  (
    '44444444-4444-4444-8444-444444444401',
    '22222222-2222-4222-8222-222222222201',
    '33333333-3333-4333-8333-333333333302',
    'demo',
    640,
    '2026-02-11T00:00:00Z',
    'demonstration-record'
  ),
  (
    '44444444-4444-4444-8444-444444444402',
    '22222222-2222-4222-8222-222222222201',
    '33333333-3333-4333-8333-333333333301',
    'demo',
    null,
    null,
    'demonstration-record'
  ),
  (
    '44444444-4444-4444-8444-444444444403',
    '22222222-2222-4222-8222-222222222202',
    '33333333-3333-4333-8333-333333333303',
    'demo',
    780,
    '2026-01-20T00:00:00Z',
    'demonstration-record'
  ),
  (
    '44444444-4444-4444-8444-444444444404',
    '22222222-2222-4222-8222-222222222203',
    '33333333-3333-4333-8333-333333333304',
    'demo',
    null,
    null,
    'demonstration-record'
  ),
  (
    '44444444-4444-4444-8444-444444444405',
    '22222222-2222-4222-8222-222222222204',
    '33333333-3333-4333-8333-333333333305',
    'demo',
    180,
    '2026-01-08T00:00:00Z',
    'demonstration-record'
  )
on conflict (id) do nothing;

insert into public.qc_photos (id, batch_id, image_url, photo_type, display_order)
values
  ('55555555-5555-4555-8555-555555555501', '44444444-4444-4444-8444-444444444401', null, 'front', 0),
  ('55555555-5555-4555-8555-555555555502', '44444444-4444-4444-8444-444444444401', null, 'back', 1),
  ('55555555-5555-4555-8555-555555555503', '44444444-4444-4444-8444-444444444401', null, 'detail', 2),
  ('55555555-5555-4555-8555-555555555504', '44444444-4444-4444-8444-444444444402', null, 'front', 0),
  ('55555555-5555-4555-8555-555555555505', '44444444-4444-4444-8444-444444444402', null, 'back', 1),
  ('55555555-5555-4555-8555-555555555506', '44444444-4444-4444-8444-444444444402', null, 'detail', 2),
  ('55555555-5555-4555-8555-555555555507', '44444444-4444-4444-8444-444444444403', null, 'front', 0),
  ('55555555-5555-4555-8555-555555555508', '44444444-4444-4444-8444-444444444403', null, 'back', 1),
  ('55555555-5555-4555-8555-555555555509', '44444444-4444-4444-8444-444444444403', null, 'detail', 2),
  ('55555555-5555-4555-8555-555555555510', '44444444-4444-4444-8444-444444444404', null, 'front', 0),
  ('55555555-5555-4555-8555-555555555511', '44444444-4444-4444-8444-444444444404', null, 'back', 1),
  ('55555555-5555-4555-8555-555555555512', '44444444-4444-4444-8444-444444444404', null, 'detail', 2),
  ('55555555-5555-4555-8555-555555555513', '44444444-4444-4444-8444-444444444405', null, 'front', 0),
  ('55555555-5555-4555-8555-555555555514', '44444444-4444-4444-8444-444444444405', null, 'back', 1),
  ('55555555-5555-4555-8555-555555555515', '44444444-4444-4444-8444-444444444405', null, 'detail', 2)
on conflict (id) do nothing;

-- Pending on purpose. Public visitors cannot read these rows.
-- The URL is not a shopping-agent or affiliate destination.
insert into public.product_links (id, product_id, agent_slug, destination_url, verification_status)
values
  (
    '66666666-6666-4666-8666-666666666601',
    '22222222-2222-4222-8222-222222222201',
    'kakobuy',
    'https://example.invalid/not-a-real-agent-link',
    'pending'
  )
on conflict (product_id, agent_slug) do nothing;
