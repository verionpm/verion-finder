import type { MarketplacePlatform } from "../marketplace/parse-link.ts";

export type ImportIdentity = {
  platform: MarketplacePlatform;
  externalItemId: string;
  canonicalUrl: string;
};

export type ImportVariant = {
  size: string | null;
  color: string | null;
  skuIdentifier: string | null;
};

export type ProviderProduct = {
  kind: "mock" | "live";
  providerSlug: string;
  platform: MarketplacePlatform;
  externalItemId: string;
  rawTitleZh: string;
  translatedTitleEn: string | null;
  priceCny: number | null;
  currency: string;
  seller: { externalSellerId: string; name: string } | null;
  category: string | null;
  images: { url: string }[];
  variants: ImportVariant[];
  sourceUrl: string;
  retrievedAt: string;
  label: string;
};

export interface ImportProvider {
  slug: string;
  kind: "mock" | "live";
  retrieve(identity: ImportIdentity): Promise<ProviderProduct>;
}

export type ApprovedImport = {
  platform: MarketplacePlatform;
  externalItemId: string;
  sourceUrl: string;
  rawTitleZh: string;
  translatedTitleEn: string;
  category: "hoodies" | "sneakers" | "jackets" | "pants" | "accessories";
  priceCny: number;
  coverImageUrl: string | null;
  sellerExternalId: string;
  sellerName: string;
  variants: ImportVariant[];
  providerSlug: "mock";
  retrievedAt: string;
};
