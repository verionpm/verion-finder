import { approvedImageUrl } from "./images.ts";
import type { ImportIdentity, ProviderProduct } from "./types.ts";

export type ProviderValidation =
  | { ok: true; product: ProviderProduct }
  | { ok: false; message: string };

export function validateProviderProduct(
  product: ProviderProduct,
  identity: ImportIdentity,
  imageHosts: readonly string[] = [],
): ProviderValidation {
  if (product.kind === "mock") {
    if (product.providerSlug !== "mock" || !product.label.toLowerCase().includes("mock")) {
      return { ok: false, message: "Mock provider data must be labeled as mock." };
    }
  } else if (product.kind === "live") {
    if (
      product.providerSlug === "mock" ||
      product.label.toLowerCase().includes("mock") ||
      !product.label.toLowerCase().includes("live")
    ) {
      return {
        ok: false,
        message: "Live provider data must be labeled as live and cannot use mock data.",
      };
    }
  } else {
    return { ok: false, message: "The provider response is not valid." };
  }

  if (
    product.platform !== identity.platform ||
    product.externalItemId !== identity.externalItemId ||
    product.sourceUrl !== identity.canonicalUrl
  ) {
    return {
      ok: false,
      message: "The provider response does not match this product.",
    };
  }

  if (product.currency !== "CNY") {
    return { ok: false, message: "The provider response must use CNY." };
  }

  if (
    product.priceCny !== null &&
    (!Number.isFinite(product.priceCny) || product.priceCny < 0 || product.priceCny > 9_999_999)
  ) {
    return { ok: false, message: "The provider price is not valid." };
  }

  if (!product.rawTitleZh.trim() || product.rawTitleZh.trim().length > 200) {
    return { ok: false, message: "The provider title is not valid." };
  }

  const retrieved = Date.parse(product.retrievedAt);
  const drift = retrieved - Date.now();
  if (!Number.isFinite(retrieved) || drift > 5 * 60 * 1000 || drift < -24 * 60 * 60 * 1000) {
    return { ok: false, message: "The provider retrieval time is not valid." };
  }

  if (product.images.length > 8 || product.variants.length > 20) {
    return { ok: false, message: "The provider response is too large." };
  }

  for (const image of product.images) {
    if (!approvedImageUrl(image.url, imageHosts)) {
      return { ok: false, message: "A provider image host is not approved." };
    }
  }

  return { ok: true, product };
}
