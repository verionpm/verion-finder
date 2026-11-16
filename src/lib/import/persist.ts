import { createClient } from "@/lib/supabase/server";
import { publicImportError } from "@/lib/import/plan";
import type { ApprovedImport } from "@/lib/import/types";
import type { MarketplacePlatform } from "@/lib/marketplace/parse-link";

export type SaveResult =
  | { ok: true; productId: string; jobId: string | null; action: "inserted" | "updated_draft" }
  | { ok: false; message: string };

export async function saveApprovedImport(value: ApprovedImport): Promise<SaveResult> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("save_approved_import", {
    p_platform: value.platform,
    p_external_item_id: value.externalItemId,
    p_raw_title_zh: value.rawTitleZh,
    p_translated_title_en: value.translatedTitleEn,
    p_category: value.category,
    p_price_cny: value.priceCny,
    p_cover_image_url: value.coverImageUrl,
    p_seller_external_id: value.sellerExternalId,
    p_seller_name: value.sellerName,
    p_source_url: value.sourceUrl,
    p_provider_slug: value.providerSlug,
    p_variants: value.variants.map((variant) => ({
      size: variant.size,
      color: variant.color,
      sku: variant.skuIdentifier,
    })),
    p_retrieved_at: value.retrievedAt,
  });

  if (error) {
    return { ok: false, message: publicImportError(error.message) };
  }

  return readSaveResult(data);
}

export async function recordPreviewJob(input: {
  platform: MarketplacePlatform;
  externalItemId: string;
  sourceUrl: string;
}) {
  const supabase = await createClient();
  const provider = await supabase
    .from("provider_sources")
    .select("id")
    .eq("slug", "mock")
    .maybeSingle();

  if (provider.error || !provider.data) {
    return {
      ok: false as const,
      message: publicImportError(
        provider.error?.message ?? "provider_sources is not available",
      ),
    };
  }

  const job = await supabase
    .from("import_jobs")
    .insert({
      platform: input.platform,
      external_item_id: input.externalItemId,
      provider_id: provider.data.id,
      status: "previewed",
      source_url: input.sourceUrl,
    })
    .select("id")
    .single();

  if (job.error || !job.data) {
    return {
      ok: false as const,
      message: publicImportError(job.error?.message ?? "import_jobs is not available"),
    };
  }

  return { ok: true as const, id: job.data.id as string };
}

function readSaveResult(data: unknown): SaveResult {
  const row =
    data && typeof data === "object"
      ? (data as { ok?: unknown; message?: unknown; productId?: unknown; jobId?: unknown; action?: unknown })
      : null;

  if (row?.ok === true && typeof row.productId === "string") {
    return {
      ok: true,
      productId: row.productId,
      jobId: typeof row.jobId === "string" ? row.jobId : null,
      action: row.action === "updated_draft" ? "updated_draft" : "inserted",
    };
  }

  return {
    ok: false,
    message: publicImportError(
      typeof row?.message === "string" ? row.message : "The import could not be saved.",
    ),
  };
}
