-- Import jobs and provider records.
-- Writes require app_metadata.role = 'admin'.
-- Approved imports are stored as drafts. This does not publish products.
-- No live marketplace provider is seeded.

create table public.provider_sources (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  display_name text not null,
  kind text not null check (kind in ('mock', 'live')),
  last_successful_retrieval timestamptz,
  created_at timestamptz not null default now()
);

create table public.import_jobs (
  id uuid primary key default gen_random_uuid(),
  platform text not null check (platform in ('taobao', 'weidian', '1688')),
  external_item_id text not null,
  provider_id uuid not null references public.provider_sources (id) on delete restrict,
  status text not null check (status in ('previewed', 'approved', 'failed', 'blocked')),
  error_details text,
  source_url text not null,
  product_id uuid references public.products (id) on delete set null,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create index import_jobs_provider_id_idx on public.import_jobs (provider_id);
create index import_jobs_product_id_idx on public.import_jobs (product_id);
create index import_jobs_identity_idx on public.import_jobs (platform, external_item_id);

insert into public.provider_sources (id, slug, display_name, kind)
values (
  '33333333-3333-4333-8333-333333333301',
  'mock',
  'Development mock provider',
  'mock'
)
on conflict (slug) do nothing;

alter table public.provider_sources enable row level security;
alter table public.import_jobs enable row level security;
alter table public.provider_sources force row level security;
alter table public.import_jobs force row level security;

create policy provider_sources_admin_read
on public.provider_sources
for select
to authenticated
using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

create policy provider_sources_admin_update
on public.provider_sources
for update
to authenticated
using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
with check ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

create policy import_jobs_admin_read
on public.import_jobs
for select
to authenticated
using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

create policy import_jobs_admin_insert
on public.import_jobs
for insert
to authenticated
with check ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

create policy sellers_admin_read
on public.sellers
for select
to authenticated
using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

create policy sellers_admin_insert
on public.sellers
for insert
to authenticated
with check ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

create policy products_admin_insert
on public.products
for insert
to authenticated
with check (
  (select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  and status = 'draft'
);

create policy products_admin_update
on public.products
for update
to authenticated
using (
  (select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  and status = 'draft'
)
with check (
  (select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  and status = 'draft'
);

create policy product_variants_admin_read
on public.product_variants
for select
to authenticated
using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

create policy product_variants_admin_insert
on public.product_variants
for insert
to authenticated
with check ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

grant select, update on public.provider_sources to authenticated;
grant select, insert on public.import_jobs to authenticated;
grant select, insert on public.sellers to authenticated;
grant insert, update on public.products to authenticated;
grant select, insert on public.product_variants to authenticated;

grant select, insert, update, delete on public.provider_sources to service_role;
grant select, insert, update, delete on public.import_jobs to service_role;

revoke insert, update, delete, truncate on public.provider_sources from anon;
revoke insert, update, delete, truncate on public.import_jobs from anon;
revoke update, delete, truncate on public.import_jobs from authenticated;
revoke delete, truncate on public.provider_sources from authenticated;

create or replace function public.save_approved_import(
  p_platform text,
  p_external_item_id text,
  p_raw_title_zh text,
  p_translated_title_en text,
  p_category text,
  p_price_cny numeric,
  p_cover_image_url text,
  p_seller_external_id text,
  p_seller_name text,
  p_source_url text,
  p_provider_slug text,
  p_variants jsonb,
  p_retrieved_at timestamptz
)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  existing_id uuid;
  existing_status text;
  v_seller_id uuid;
  saved_product_id uuid;
  provider_id uuid;
  saved_action text;
  job_id uuid;
begin
  if (select auth.jwt() -> 'app_metadata' ->> 'role') is distinct from 'admin' then
    raise exception 'Administrator privileges are required.' using errcode = '42501';
  end if;

  if p_platform not in ('taobao', 'weidian', '1688')
    or p_category not in ('hoodies', 'sneakers', 'jackets', 'pants', 'accessories')
    or p_provider_slug is distinct from 'mock'
    or char_length(btrim(p_external_item_id)) < 6
    or char_length(btrim(p_raw_title_zh)) not between 1 and 200
    or char_length(btrim(p_translated_title_en)) not between 1 and 200
    or char_length(btrim(p_seller_external_id)) not between 1 and 80
    or char_length(btrim(p_seller_name)) not between 1 and 120
    or p_price_cny is null
    or p_price_cny < 0
    or p_price_cny > 9999999.99
    or left(p_source_url, 8) <> 'https://'
    or char_length(p_source_url) > 500
    or jsonb_typeof(p_variants) is distinct from 'array'
    or jsonb_array_length(p_variants) > 20
    or (
      p_cover_image_url is not null
      and left(p_cover_image_url, 8) <> 'https://'
    ) then
    raise exception 'The approved import is not valid.';
  end if;

  select id into provider_id
  from public.provider_sources
  where slug = p_provider_slug;

  if provider_id is null then
    raise exception 'The import provider is not available.';
  end if;

  select products.id, products.status
  into existing_id, existing_status
  from public.products
  where products.platform = p_platform
    and products.external_item_id = p_external_item_id
  for update;

  if found and existing_status <> 'draft' then
    raise exception 'This product already exists and was not changed.';
  end if;

  insert into public.sellers (platform, external_seller_id, name)
  values (p_platform, btrim(p_seller_external_id), btrim(p_seller_name))
  on conflict (platform, external_seller_id) do nothing;

  select sellers.id into v_seller_id
  from public.sellers
  where sellers.platform = p_platform
    and sellers.external_seller_id = btrim(p_seller_external_id);

  if v_seller_id is null then
    raise exception 'The seller could not be saved.';
  end if;

  if existing_id is null then
    insert into public.products (
      seller_id,
      platform,
      external_item_id,
      raw_title_zh,
      translated_title_en,
      category,
      price_cny,
      cover_image_url,
      status
    )
    values (
      v_seller_id,
      p_platform,
      btrim(p_external_item_id),
      btrim(p_raw_title_zh),
      btrim(p_translated_title_en),
      p_category,
      p_price_cny,
      p_cover_image_url,
      'draft'
    )
    returning id into saved_product_id;
    saved_action := 'inserted';
  else
    update public.products
    set
      seller_id = v_seller_id,
      raw_title_zh = btrim(p_raw_title_zh),
      translated_title_en = btrim(p_translated_title_en),
      category = p_category,
      price_cny = p_price_cny,
      cover_image_url = coalesce(p_cover_image_url, products.cover_image_url),
      status = 'draft'
    where products.id = existing_id
      and products.status = 'draft'
    returning products.id into saved_product_id;

    if saved_product_id is null then
      raise exception 'This product already exists and was not changed.';
    end if;
    saved_action := 'updated_draft';
  end if;

  insert into public.product_variants (product_id, size, color, sku_identifier)
  select
    saved_product_id,
    nullif(btrim(variant.size), ''),
    nullif(btrim(variant.color), ''),
    nullif(btrim(variant.sku), '')
  from jsonb_to_recordset(p_variants) as variant(size text, color text, sku text)
  where nullif(btrim(coalesce(variant.size, '')), '') is not null
    or nullif(btrim(coalesce(variant.color, '')), '') is not null
    or nullif(btrim(coalesce(variant.sku, '')), '') is not null
  on conflict (product_id, size, color) do nothing;

  update public.provider_sources
  set last_successful_retrieval = coalesce(p_retrieved_at, now())
  where id = provider_id
    and (
      last_successful_retrieval is null
      or last_successful_retrieval < coalesce(p_retrieved_at, now())
    );

  insert into public.import_jobs (
    platform,
    external_item_id,
    provider_id,
    status,
    source_url,
    product_id,
    completed_at
  )
  values (
    p_platform,
    btrim(p_external_item_id),
    provider_id,
    'approved',
    p_source_url,
    saved_product_id,
    now()
  )
  returning id into job_id;

  return jsonb_build_object(
    'ok', true,
    'productId', saved_product_id,
    'jobId', job_id,
    'action', saved_action
  );
exception
  when sqlstate '42501' then
    raise;
  when others then
    insert into public.import_jobs (
      platform,
      external_item_id,
      provider_id,
      status,
      error_details,
      source_url,
      completed_at
    )
    select
      p_platform,
      btrim(p_external_item_id),
      provider_sources.id,
      'failed',
      left(sqlerrm, 500),
      p_source_url,
      now()
    from public.provider_sources
    where provider_sources.slug = p_provider_slug
      and p_platform in ('taobao', 'weidian', '1688')
      and char_length(btrim(coalesce(p_external_item_id, ''))) between 6 and 20
      and left(coalesce(p_source_url, ''), 8) = 'https://';

    return jsonb_build_object('ok', false, 'message', left(sqlerrm, 300));
end;
$$;

revoke all on function public.save_approved_import(
  text, text, text, text, text, numeric, text, text, text, text, text, jsonb, timestamptz
) from public, anon;

grant execute on function public.save_approved_import(
  text, text, text, text, text, numeric, text, text, text, text, text, jsonb, timestamptz
) to authenticated, service_role;
