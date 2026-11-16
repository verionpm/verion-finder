import { createClient } from "@/lib/supabase/server";
import {
  findStoredProduct,
  type StoredProductIdentity,
} from "@/lib/marketplace/product-identity";
import type { MarketplacePlatform } from "@/lib/marketplace/parse-link";

export type ProductLookup =
  | { ok: true; product: StoredProductIdentity | null }
  | { ok: false; message: string };

type ProductIdentityRow = {
  id: string;
  platform: string;
  external_item_id: string;
  translated_title_en: string;
  status: string;
};

export async function lookupProductIdentity(
  platform: MarketplacePlatform,
  externalItemId: string,
): Promise<ProductLookup> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("products")
    .select("id, platform, external_item_id, translated_title_en, status")
    .eq("platform", platform)
    .eq("external_item_id", externalItemId)
    .maybeSingle();

  if (error) {
    return { ok: false, message: error.message };
  }

  if (!data) {
    return { ok: true, product: null };
  }

  const row = data as ProductIdentityRow;
  const product = findStoredProduct(
    [
      {
        id: row.id,
        platform: row.platform,
        externalItemId: row.external_item_id,
        title: row.translated_title_en,
        status: row.status,
      },
    ],
    platform,
    externalItemId,
  );

  return { ok: true, product };
}
