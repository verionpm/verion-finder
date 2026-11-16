import { createClient } from "@/lib/supabase/server";
import {
  filterCatalog,
  priceBounds,
  type CatalogQuery,
} from "@/lib/catalog";
import { mapProduct, type CatalogProduct, type ProductRow } from "@/lib/product-record";

const listColumns = `
  id,
  translated_title_en,
  raw_title_zh,
  category,
  price_cny,
  cover_image_url,
  platform,
  external_item_id,
  created_at,
  sellers ( name ),
  product_variants ( size, color ),
  qc_batches ( id, qc_photos ( id ) )
`;

const detailColumns = `
  id,
  translated_title_en,
  raw_title_zh,
  category,
  price_cny,
  cover_image_url,
  platform,
  external_item_id,
  created_at,
  sellers ( name ),
  product_variants ( size, color ),
  qc_batches (
    id,
    weight_grams,
    inspected_at,
    source_agent,
    product_variants ( size ),
    qc_photos ( id, image_url, photo_type, display_order )
  ),
  product_links ( agent_slug, destination_url, verification_status )
`;

export type CatalogResult =
  | { ok: true; products: CatalogProduct[]; publishedCount: number }
  | { ok: false; message: string };

export type ProductResult =
  | { ok: true; product: CatalogProduct | null }
  | { ok: false; message: string };

function failureMessage(error: { message: string }) {
  return error.message;
}

export async function queryCatalog(query: CatalogQuery): Promise<CatalogResult> {
  const supabase = await createClient();
  let request = supabase
    .from("products")
    .select(listColumns)
    .eq("status", "published")
    .order("created_at", { ascending: true });

  if (query.category !== "all") {
    request = request.eq("category", query.category);
  }

  const bounds = priceBounds(query.price);
  if (bounds.min !== null) {
    request = request.gte("price_cny", bounds.min);
  }
  if (bounds.max !== null) {
    request = request.lte("price_cny", bounds.max);
  }

  const [list, count] = await Promise.all([
    request,
    supabase
      .from("products")
      .select("id", { count: "exact", head: true })
      .eq("status", "published"),
  ]);

  if (list.error) {
    return { ok: false, message: failureMessage(list.error) };
  }
  if (count.error) {
    return { ok: false, message: failureMessage(count.error) };
  }

  const products = filterCatalog(
    ((list.data ?? []) as ProductRow[]).map(mapProduct),
    query,
  );

  return {
    ok: true,
    products,
    publishedCount: count.count ?? 0,
  };
}

export async function queryPublishedProduct(id: string): Promise<ProductResult> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("products")
    .select(detailColumns)
    .eq("id", id)
    .eq("status", "published")
    .maybeSingle();

  if (error) {
    return { ok: false, message: failureMessage(error) };
  }

  return {
    ok: true,
    product: data ? mapProduct(data as ProductRow) : null,
  };
}

export function isProductId(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
}
