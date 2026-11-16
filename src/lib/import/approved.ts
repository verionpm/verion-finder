import { approvedImageUrl } from "./images.ts";
import type { ApprovedImport, ImportVariant } from "./types.ts";
import type { MarketplacePlatform } from "../marketplace/parse-link.ts";

const categories = ["hoodies", "sneakers", "jackets", "pants", "accessories"] as const;

function clean(value: string, max: number) {
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > max) {
    return null;
  }
  return trimmed;
}

export function buildApprovedImport(input: {
  platform: MarketplacePlatform;
  externalItemId: string;
  sourceUrl: string;
  rawTitleZh: string;
  translatedTitleEn: string;
  category: string;
  priceCny: string;
  coverImageUrl: string;
  sellerExternalId: string;
  sellerName: string;
  variants: ImportVariant[];
  retrievedAt: string;
}): { ok: true; value: ApprovedImport } | { ok: false; message: string } {
  const rawTitleZh = clean(input.rawTitleZh, 200);
  const translatedTitleEn = clean(input.translatedTitleEn, 200);
  const sellerExternalId = clean(input.sellerExternalId, 80);
  const sellerName = clean(input.sellerName, 120);
  const category = categories.find((item) => item === input.category);

  if (!rawTitleZh || !translatedTitleEn || !sellerExternalId || !sellerName || !category) {
    return { ok: false, message: "Title, category, and seller are required." };
  }

  const priceCny = Number(input.priceCny);
  if (!Number.isFinite(priceCny) || priceCny < 0 || priceCny > 9_999_999) {
    return { ok: false, message: "Enter a valid CNY price." };
  }

  const coverImageUrl = input.coverImageUrl.trim()
    ? approvedImageUrl(input.coverImageUrl.trim())
    : null;
  if (input.coverImageUrl.trim() && !coverImageUrl) {
    return { ok: false, message: "That image host is not approved." };
  }

  if (!Number.isFinite(Date.parse(input.retrievedAt))) {
    return { ok: false, message: "The retrieval time is not valid." };
  }

  const variants = input.variants.slice(0, 20).map((variant) => ({
    size: variant.size ? clean(variant.size, 40) : null,
    color: variant.color ? clean(variant.color, 40) : null,
    skuIdentifier: variant.skuIdentifier ? clean(variant.skuIdentifier, 80) : null,
  }));

  return {
    ok: true,
    value: {
      platform: input.platform,
      externalItemId: input.externalItemId,
      sourceUrl: input.sourceUrl,
      rawTitleZh,
      translatedTitleEn,
      category,
      priceCny,
      coverImageUrl,
      sellerExternalId,
      sellerName,
      variants: variants.filter((variant) => variant.size || variant.color || variant.skuIdentifier),
      providerSlug: "mock",
      retrievedAt: input.retrievedAt,
    },
  };
}
