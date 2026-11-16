-- Public visitors may request an import. Only the worker role can write products.
-- pgmq is not exposed to anon. Mock products are never published here.
-- Run this after enabling the pgmq extension (Supabase Queues).

create extension if not exists pgmq with schema pgmq;

do $queue$
begin
  perform pgmq.create('product_import');
exception
  when others then
    if sqlerrm not ilike '%already exists%' then
      raise;
    end if;
end
$queue$;

alter table public.import_jobs
  add column attempt_count integer not null default 0,
  add column error_code text,
  add column updated_at timestamptz not null default now(),
  add column requested_by uuid;

alter table public.import_jobs
  drop constraint import_jobs_status_check;

alter table public.import_jobs
  add constraint import_jobs_status_check
  check (
    status in (
      'previewed',
      'approved',
      'blocked',
      'queued',
      'processing',
      'completed',
      'failed',
      'unsupported',
      'needs_review'
    )
  );

alter table public.import_jobs
  add constraint import_jobs_attempt_count_check
  check (attempt_count between 0 and 10);

alter table public.import_jobs
  add constraint import_jobs_error_code_check
  check (
    error_code is null
    or error_code in (
      'provider_not_configured',
      'provider_timeout',
      'provider_unavailable',
      'provider_rate_limited',
      'provider_auth',
      'product_not_found',
      'invalid_metadata',
      'mock_rejected',
      'existing_record',
      'persistence_failed'
    )
  );

create unique index import_jobs_one_active_identity
on public.import_jobs (platform, external_item_id)
where status in ('queued', 'processing', 'needs_review');

create index import_jobs_created_at_idx on public.import_jobs (created_at);

create or replace function public.set_import_jobs_updated_at()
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

create trigger import_jobs_set_updated_at
before update on public.import_jobs
for each row
execute function public.set_import_jobs_updated_at();

revoke all on function public.set_import_jobs_updated_at() from public, anon, authenticated;

create or replace function public.request_product_import(
  p_platform text,
  p_external_item_id text,
  p_canonical_url text
)
returns jsonb
language plpgsql
security definer
set search_path = public, pgmq
as $$
declare
  v_expected text;
  v_product_id uuid;
  v_product_status text;
  v_job_id uuid;
  v_job_status text;
  v_provider_id uuid;
  v_live_count integer;
  v_active integer;
  v_recent integer;
  v_today integer;
  v_user_hour integer;
begin
  if p_platform not in ('taobao', 'weidian', '1688')
    or p_external_item_id !~ '^[0-9]{6,20}$' then
    return jsonb_build_object('ok', false, 'code', 'unsupported');
  end if;

  v_expected := case p_platform
    when 'weidian' then 'https://weidian.com/item.html?itemID=' || p_external_item_id
    when 'taobao' then 'https://item.taobao.com/item.htm?id=' || p_external_item_id
    else 'https://detail.1688.com/offer/' || p_external_item_id || '.html'
  end;

  if p_canonical_url is distinct from v_expected then
    return jsonb_build_object('ok', false, 'code', 'unsupported');
  end if;

  perform pg_advisory_xact_lock(hashtext('product_import'), hashtext(p_platform || ':' || p_external_item_id));

  select products.id, products.status
  into v_product_id, v_product_status
  from public.products
  where products.platform = p_platform
    and products.external_item_id = p_external_item_id;

  if v_product_status = 'published' then
    return jsonb_build_object('ok', true, 'outcome', 'existing_product', 'productId', v_product_id);
  end if;

  if v_product_id is not null then
    return jsonb_build_object('ok', false, 'code', 'existing_record');
  end if;

  select import_jobs.id, import_jobs.status
  into v_job_id, v_job_status
  from public.import_jobs
  where import_jobs.platform = p_platform
    and import_jobs.external_item_id = p_external_item_id
    and import_jobs.status in ('queued', 'processing', 'needs_review')
  order by import_jobs.created_at desc
  limit 1;

  if v_job_id is not null then
    return jsonb_build_object(
      'ok', true,
      'outcome', 'existing_job',
      'jobId', v_job_id,
      'status', v_job_status
    );
  end if;

  select count(*) into v_live_count
  from public.provider_sources
  where kind = 'live';

  if v_live_count is distinct from 1 then
    return jsonb_build_object('ok', false, 'code', 'provider_not_configured');
  end if;

  select id into v_provider_id
  from public.provider_sources
  where kind = 'live';

  select count(*) into v_active
  from public.import_jobs
  where status in ('queued', 'processing');

  select count(*) into v_recent
  from public.import_jobs
  where created_at > now() - interval '1 minute';

  select count(*) into v_today
  from public.import_jobs
  where created_at > now() - interval '1 day';

  if auth.uid() is not null then
    select count(*) into v_user_hour
    from public.import_jobs
    where requested_by = auth.uid()
      and created_at > now() - interval '1 hour';
  else
    v_user_hour := 0;
  end if;

  if v_active >= 10 or v_recent >= 30 or v_today >= 200 or v_user_hour >= 20 then
    return jsonb_build_object('ok', false, 'code', 'limit_reached');
  end if;

  insert into public.import_jobs (
    platform,
    external_item_id,
    provider_id,
    status,
    source_url,
    requested_by
  )
  values (
    p_platform,
    p_external_item_id,
    v_provider_id,
    'queued',
    p_canonical_url,
    auth.uid()
  )
  returning id into v_job_id;

  perform pgmq.send(
    'product_import',
    jsonb_build_object('jobId', v_job_id),
    0
  );

  return jsonb_build_object('ok', true, 'outcome', 'queued', 'jobId', v_job_id, 'status', 'queued');
exception
  when unique_violation then
    select import_jobs.id, import_jobs.status
    into v_job_id, v_job_status
    from public.import_jobs
    where import_jobs.platform = p_platform
      and import_jobs.external_item_id = p_external_item_id
      and import_jobs.status in ('queued', 'processing', 'needs_review')
    limit 1;

    if v_job_id is null then
      return jsonb_build_object('ok', false, 'code', 'limit_reached');
    end if;

    return jsonb_build_object(
      'ok', true,
      'outcome', 'existing_job',
      'jobId', v_job_id,
      'status', v_job_status
    );
end;
$$;

revoke all on function public.request_product_import(text, text, text) from public;
grant execute on function public.request_product_import(text, text, text) to anon, authenticated, service_role;

create or replace function public.public_import_job_status(p_job_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_status text;
  v_error text;
  v_product_id uuid;
begin
  select status, error_code, product_id
  into v_status, v_error, v_product_id
  from public.import_jobs
  where id = p_job_id;

  if v_status is null then
    return jsonb_build_object('ok', false, 'code', 'not_found');
  end if;

  return jsonb_build_object(
    'ok', true,
    'status', v_status,
    'errorCode', v_error,
    'productId', case when v_status = 'completed' then v_product_id else null end
  );
end;
$$;

revoke all on function public.public_import_job_status(uuid) from public;
grant execute on function public.public_import_job_status(uuid) to anon, authenticated, service_role;

create or replace function public.claim_product_import(p_visibility_seconds integer)
returns jsonb
language plpgsql
security definer
set search_path = public, pgmq
as $$
declare
  v_message record;
  v_job_id uuid;
  v_job public.import_jobs%rowtype;
begin
  if p_visibility_seconds < 30 or p_visibility_seconds > 900 then
    return jsonb_build_object('ok', false, 'code', 'persistence_failed');
  end if;

  select msg_id, message
  into v_message
  from pgmq.read('product_import', p_visibility_seconds, 1);

  if not found then
    return jsonb_build_object('ok', true, 'message', null);
  end if;

  v_job_id := nullif(v_message.message ->> 'jobId', '')::uuid;

  update public.import_jobs
  set status = 'processing',
      attempt_count = attempt_count + 1
  where id = v_job_id
    and status in ('queued', 'processing')
  returning * into v_job;

  if v_job.id is null then
    perform pgmq.archive('product_import', v_message.msg_id);
    return jsonb_build_object('ok', true, 'message', null);
  end if;

  return jsonb_build_object(
    'ok', true,
    'message', jsonb_build_object(
      'messageId', v_message.msg_id,
      'jobId', v_job.id,
      'platform', v_job.platform,
      'externalItemId', v_job.external_item_id,
      'canonicalUrl', v_job.source_url,
      'attempt', v_job.attempt_count
    )
  );
end;
$$;

revoke all on function public.claim_product_import(integer) from public, anon, authenticated;
grant execute on function public.claim_product_import(integer) to service_role;

create or replace function public.settle_product_import(
  p_message_id bigint,
  p_job_id uuid,
  p_status text,
  p_error_code text,
  p_delay_seconds integer,
  p_existing_product_id uuid,
  p_product jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public, pgmq
as $$
declare
  v_job public.import_jobs%rowtype;
  v_provider_kind text;
  v_existing_id uuid;
  v_existing_status text;
  v_seller_id uuid;
  v_product_id uuid;
  v_cover text;
  v_category text;
  v_price numeric;
begin
  if p_status not in ('queued', 'completed', 'failed', 'needs_review') then
    return jsonb_build_object('ok', false, 'code', 'persistence_failed');
  end if;

  select * into v_job
  from public.import_jobs
  where id = p_job_id
  for update;

  if v_job.id is null then
    perform pgmq.archive('product_import', p_message_id);
    return jsonb_build_object('ok', false, 'code', 'not_found');
  end if;

  select kind into v_provider_kind
  from public.provider_sources
  where id = v_job.provider_id;

  if p_status = 'queued' then
    update public.import_jobs
    set status = 'queued',
        error_code = p_error_code
    where id = v_job.id;

    perform pgmq.send(
      'product_import',
      jsonb_build_object('jobId', v_job.id),
      greatest(p_delay_seconds, 0)
    );
    perform pgmq.archive('product_import', p_message_id);
    return jsonb_build_object('ok', true, 'status', 'queued');
  end if;

  if p_status = 'completed' and p_existing_product_id is not null and p_product is null then
    if exists (
      select 1
      from public.products
      where products.id = p_existing_product_id
        and products.platform = v_job.platform
        and products.external_item_id = v_job.external_item_id
        and products.status = 'published'
    ) then
      update public.import_jobs
      set status = 'completed',
          error_code = null,
          product_id = p_existing_product_id,
          completed_at = now()
      where id = v_job.id;
      perform pgmq.archive('product_import', p_message_id);
      return jsonb_build_object('ok', true, 'status', 'completed', 'productId', p_existing_product_id, 'unchanged', true);
    end if;

    update public.import_jobs
    set status = 'needs_review',
        error_code = 'existing_record',
        completed_at = now()
    where id = v_job.id;
    perform pgmq.archive('product_import', p_message_id);
    return jsonb_build_object('ok', false, 'code', 'existing_record');
  end if;

  if p_status = 'completed' and p_product is not null then
    if v_provider_kind is distinct from 'live' then
      update public.import_jobs
      set status = 'failed',
          error_code = 'mock_rejected',
          completed_at = now()
      where id = v_job.id;
      perform pgmq.archive('product_import', p_message_id);
      return jsonb_build_object('ok', false, 'code', 'mock_rejected');
    end if;

    perform pg_advisory_xact_lock(hashtext('product_import'), hashtext(v_job.platform || ':' || v_job.external_item_id));

    select products.id, products.status
    into v_existing_id, v_existing_status
    from public.products
    where products.platform = v_job.platform
      and products.external_item_id = v_job.external_item_id
    for update;

    if v_existing_status = 'published' then
      update public.import_jobs
      set status = 'completed',
          error_code = null,
          product_id = v_existing_id,
          completed_at = now()
      where id = v_job.id;
      perform pgmq.archive('product_import', p_message_id);
      return jsonb_build_object('ok', true, 'status', 'completed', 'productId', v_existing_id, 'unchanged', true);
    end if;

    if v_existing_id is not null then
      update public.import_jobs
      set status = 'needs_review',
          error_code = 'existing_record',
          completed_at = now()
      where id = v_job.id;
      perform pgmq.archive('product_import', p_message_id);
      return jsonb_build_object('ok', false, 'code', 'existing_record');
    end if;

    v_category := p_product ->> 'category';
    v_price := (p_product ->> 'priceCny')::numeric;
    v_cover := p_product ->> 'coverImageUrl';

    if v_category not in ('hoodies', 'sneakers', 'jackets', 'pants', 'accessories')
      or v_price is null
      or v_price < 0
      or v_price > 9999999.99
      or left(coalesce(v_cover, ''), 8) <> 'https://'
      or char_length(btrim(coalesce(p_product ->> 'rawTitleZh', ''))) not between 1 and 200
      or char_length(btrim(coalesce(p_product ->> 'translatedTitleEn', ''))) not between 1 and 200
      or char_length(btrim(coalesce(p_product ->> 'sellerExternalId', ''))) not between 1 and 80
      or char_length(btrim(coalesce(p_product ->> 'sellerName', ''))) not between 1 and 120
      or coalesce(p_product ->> 'rawTitleZh', '') ~ '[<>]'
      or coalesce(p_product ->> 'translatedTitleEn', '') ~ '[<>]'
      or jsonb_typeof(p_product -> 'variants') is distinct from 'array' then
      update public.import_jobs
      set status = 'needs_review',
          error_code = 'invalid_metadata',
          completed_at = now()
      where id = v_job.id;
      perform pgmq.archive('product_import', p_message_id);
      return jsonb_build_object('ok', false, 'code', 'invalid_metadata');
    end if;

    insert into public.sellers (platform, external_seller_id, name)
    values (v_job.platform, btrim(p_product ->> 'sellerExternalId'), btrim(p_product ->> 'sellerName'))
    on conflict (platform, external_seller_id) do nothing;

    select sellers.id into v_seller_id
    from public.sellers
    where sellers.platform = v_job.platform
      and sellers.external_seller_id = btrim(p_product ->> 'sellerExternalId');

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
      v_job.platform,
      v_job.external_item_id,
      btrim(p_product ->> 'rawTitleZh'),
      btrim(p_product ->> 'translatedTitleEn'),
      v_category,
      v_price,
      v_cover,
      'published'
    )
    returning id into v_product_id;

    insert into public.product_variants (product_id, size, color, sku_identifier)
    select
      v_product_id,
      nullif(btrim(item ->> 'size'), ''),
      nullif(btrim(item ->> 'color'), ''),
      nullif(btrim(item ->> 'sku'), '')
    from jsonb_array_elements(p_product -> 'variants') item
    on conflict (product_id, size, color) do nothing;

    update public.import_jobs
    set status = 'completed',
        error_code = null,
        product_id = v_product_id,
        completed_at = now()
    where id = v_job.id;

    update public.provider_sources
    set last_successful_retrieval = now()
    where id = v_job.provider_id
      and kind = 'live';

    perform pgmq.archive('product_import', p_message_id);
    return jsonb_build_object('ok', true, 'status', 'completed', 'productId', v_product_id);
  end if;

  update public.import_jobs
  set status = p_status,
      error_code = p_error_code,
      completed_at = now()
  where id = v_job.id;

  perform pgmq.archive('product_import', p_message_id);
  return jsonb_build_object('ok', true, 'status', p_status);
end;
$$;

revoke all on function public.settle_product_import(bigint, uuid, text, text, integer, uuid, jsonb)
from public, anon, authenticated;
grant execute on function public.settle_product_import(bigint, uuid, text, text, integer, uuid, jsonb)
to service_role;

revoke insert, update, delete, truncate on public.products from anon, authenticated;
revoke insert, update, delete, truncate on public.import_jobs from anon;
revoke update, delete, truncate on public.import_jobs from authenticated;
