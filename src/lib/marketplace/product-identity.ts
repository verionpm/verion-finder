import type { MarketplacePlatform } from "./parse-link.ts";

export type StoredProductIdentity = {
  id: string;
  platform: string;
  externalItemId: string;
  title: string;
  status: string;
};

export function findStoredProduct(
  products: readonly StoredProductIdentity[],
  platform: MarketplacePlatform,
  externalItemId: string,
) {
  return (
    products.find(
      (product) =>
        product.platform === platform && product.externalItemId === externalItemId,
    ) ?? null
  );
}
