-- Catalog tables for Verion Finder.
-- Administrative writes are intentionally disabled.
-- There are no INSERT, UPDATE, or DELETE policies.
-- anon and authenticated can only SELECT the rows described below.
--
-- To allow an administrator to write later:
-- 1. Create the user in Supabase Auth.
-- 2. Set that user's app_metadata to {"role":"admin"}.
--    Do not store the role in user_metadata. Users can edit user_metadata themselves.
-- 3. Add INSERT, UPDATE, and DELETE policies that check
--    (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'.
--    UPDATE policies need both USING and WITH CHECK.
-- 4. Grant insert, update, and delete on these tables to authenticated.
-- Until those steps are done, writing stays denied for every public client.

create or replace function public.set_products_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

revoke all on function public.set_products_updated_at() from public;
revoke all on function public.set_products_updated_at() from anon, authenticated;

create table public.sellers (
  id uuid primary key default gen_random_uuid(),
  platform text not null check (platform in ('taobao', 'weidian', '1688', 'demo')),
  external_seller_id text not null,
  name text not null,
  created_at timestamptz not null default now(),
  unique (platform, external_seller_id)
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references public.sellers (id) on delete restrict,
  platform text not null check (platform in ('taobao', 'weidian', '1688', 'demo')),
  external_item_id text not null,
  raw_title_zh text not null,
  translated_title_en text not null,
  category text not null check (
    category in ('hoodies', 'sneakers', 'jackets', 'pants', 'accessories')
  ),
  price_cny numeric(12, 2) not null check (price_cny >= 0),
  cover_image_url text,
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (platform, external_item_id)
);

create trigger products_set_updated_at
before update on public.products
for each row
execute function public.set_products_updated_at();

create table public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  size text,
  color text,
  sku_identifier text,
  unique nulls not distinct (product_id, size, color)
);

create table public.qc_batches (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  variant_id uuid references public.product_variants (id) on delete set null,
  source_agent text,
  weight_grams integer check (weight_grams is null or weight_grams >= 0),
  inspected_at timestamptz,
  source_reference text
);

create table public.qc_photos (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references public.qc_batches (id) on delete cascade,
  image_url text,
  photo_type text not null check (photo_type in ('front', 'back', 'detail')),
  display_order integer not null check (display_order >= 0),
  unique (batch_id, display_order)
);

create table public.product_links (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  agent_slug text not null check (agent_slug in ('kakobuy', 'litbuy', 'boonbuy')),
  destination_url text not null,
  verification_status text not null default 'pending' check (
    verification_status in ('pending', 'approved', 'rejected')
  ),
  unique (product_id, agent_slug)
);

create index products_seller_id_idx on public.products (seller_id);
create index products_published_category_idx on public.products (category) where status = 'published';
create index products_published_price_idx on public.products (price_cny) where status = 'published';
create index product_variants_product_id_idx on public.product_variants (product_id);
create index qc_batches_product_id_idx on public.qc_batches (product_id);
create index qc_batches_variant_id_idx on public.qc_batches (variant_id);
create index qc_photos_batch_id_idx on public.qc_photos (batch_id, display_order);
create index product_links_product_id_idx on public.product_links (product_id);

alter table public.sellers enable row level security;
alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.qc_batches enable row level security;
alter table public.qc_photos enable row level security;
alter table public.product_links enable row level security;

alter table public.sellers force row level security;
alter table public.products force row level security;
alter table public.product_variants force row level security;
alter table public.qc_batches force row level security;
alter table public.qc_photos force row level security;
alter table public.product_links force row level security;

create policy sellers_public_read
on public.sellers
for select
to anon, authenticated
using (
  exists (
    select 1
    from public.products
    where products.seller_id = sellers.id
      and products.status = 'published'
  )
);

create policy products_public_read
on public.products
for select
to anon, authenticated
using (status = 'published');

create policy product_variants_public_read
on public.product_variants
for select
to anon, authenticated
using (
  exists (
    select 1
    from public.products
    where products.id = product_variants.product_id
      and products.status = 'published'
  )
);

create policy qc_batches_public_read
on public.qc_batches
for select
to anon, authenticated
using (
  exists (
    select 1
    from public.products
    where products.id = qc_batches.product_id
      and products.status = 'published'
  )
);

create policy qc_photos_public_read
on public.qc_photos
for select
to anon, authenticated
using (
  exists (
    select 1
    from public.qc_batches
    join public.products on products.id = qc_batches.product_id
    where qc_batches.id = qc_photos.batch_id
      and products.status = 'published'
  )
);

create policy product_links_public_read
on public.product_links
for select
to anon, authenticated
using (
  verification_status = 'approved'
  and exists (
    select 1
    from public.products
    where products.id = product_links.product_id
      and products.status = 'published'
  )
);

grant select on public.sellers to anon, authenticated;
grant select on public.products to anon, authenticated;
grant select on public.product_variants to anon, authenticated;
grant select on public.qc_batches to anon, authenticated;
grant select on public.qc_photos to anon, authenticated;
grant select on public.product_links to anon, authenticated;

grant select, insert, update, delete on public.sellers to service_role;
grant select, insert, update, delete on public.products to service_role;
grant select, insert, update, delete on public.product_variants to service_role;
grant select, insert, update, delete on public.qc_batches to service_role;
grant select, insert, update, delete on public.qc_photos to service_role;
grant select, insert, update, delete on public.product_links to service_role;

revoke insert, update, delete, truncate on public.sellers from anon, authenticated;
revoke insert, update, delete, truncate on public.products from anon, authenticated;
revoke insert, update, delete, truncate on public.product_variants from anon, authenticated;
revoke insert, update, delete, truncate on public.qc_batches from anon, authenticated;
revoke insert, update, delete, truncate on public.qc_photos from anon, authenticated;
revoke insert, update, delete, truncate on public.product_links from anon, authenticated;
