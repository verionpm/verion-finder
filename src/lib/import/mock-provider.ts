import type { ImportIdentity, ProviderProduct } from "./types.ts";

export const mockProvider = {
  slug: "mock",
  kind: "mock" as const,
  async retrieve(identity: ImportIdentity): Promise<ProviderProduct> {
    return {
      kind: "mock",
      providerSlug: "mock",
      platform: identity.platform,
      externalItemId: identity.externalItemId,
      rawTitleZh: "模拟开发商品",
      translatedTitleEn: "Mock development listing",
      priceCny: null,
      currency: "CNY",
      seller: {
        externalSellerId: "mock-development-seller",
        name: "Mock development seller",
      },
      category: null,
      images: [],
      variants: [{ size: "Sample", color: "Sample", skuIdentifier: "mock-sku" }],
      sourceUrl: identity.canonicalUrl,
      retrievedAt: new Date().toISOString(),
      label: "Mock development data. Not a live marketplace listing.",
    };
  },
};
