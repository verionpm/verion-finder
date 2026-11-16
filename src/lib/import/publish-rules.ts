import { approvedImageUrl } from "./images.ts";
import type { ProviderProduct } from "./types.ts";

const categories = ["hoodies", "sneakers", "jackets", "pants", "accessories"] as const;

export type PublishableListing = {
  rawTitleZh: string;
  translatedTitleEn: string;
  category: (typeof categories)[number];
  priceCny: number;
  coverImageUrl: string;
  sellerExternalId: string;
  sellerName: string;
  variants: { size: string | null; color: string | null; skuIdentifier: string | null }[];
  providerSlug: string;
  sourceUrl: string;
  retrievedAt: string;
};

export function assessAutomaticPublication(
  product: ProviderProduct,
  imageHosts: readonly string[],
):
  | { action: "publish"; listing: PublishableListing }
  | { action: "needs_review"; code: "invalid_metadata" }
  | { action: "reject"; code: "mock_rejected" } {
  if (product.kind !== "live" || product.providerSlug === "mock" || /mock/i.test(product.label)) {
    return { action: "reject", code: "mock_rejected" };
  }

  const rawTitleZh = cleanText(product.rawTitleZh, 200);
  const translatedTitleEn = cleanText(product.translatedTitleEn ?? "", 200);
  const sellerExternalId = cleanText(product.seller?.externalSellerId ?? "", 80);
  const sellerName = cleanText(product.seller?.name ?? "", 120);
  const category = categories.find((item) => item === product.category);
  const price = product.priceCny;
  const images = product.images
    .map((image) => approvedImageUrl(image.url, imageHosts))
    .filter((url): url is string => Boolean(url));

  if (
    product.currency !== "CNY" ||
    !rawTitleZh ||
    !translatedTitleEn ||
    !sellerExternalId ||
    !sellerName ||
    !category ||
    price === null ||
    !Number.isFinite(price) ||
    price < 0 ||
    price > 9_999_999 ||
    images.length === 0 ||
    images.length !== product.images.length ||
    product.variants.length > 20 ||
    !product.sourceUrl.startsWith("https://") ||
    !Number.isFinite(Date.parse(product.retrievedAt))
  ) {
    return { action: "needs_review", code: "invalid_metadata" };
  }

  return {
    action: "publish",
    listing: {
      rawTitleZh,
      translatedTitleEn,
      category,
      priceCny: price,
      coverImageUrl: images[0]!,
      sellerExternalId,
      sellerName,
      variants: product.variants.slice(0, 20).map((variant) => ({
        size: variant.size ? cleanText(variant.size, 40) : null,
        color: variant.color ? cleanText(variant.color, 40) : null,
        skuIdentifier: variant.skuIdentifier ? cleanText(variant.skuIdentifier, 80) : null,
      })),
      providerSlug: product.providerSlug,
      sourceUrl: product.sourceUrl,
      retrievedAt: product.retrievedAt,
    },
  };
}

function cleanText(value: string, max: number) {
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > max || /[<>]/.test(trimmed) || trimmed.includes("\u0000")) {
    return null;
  }
  return trimmed;
}
