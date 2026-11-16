import type { ImportIdentity, ImportVariant } from "./types.ts";

export type HttpListing = {
  platform: ImportIdentity["platform"];
  externalItemId: string;
  rawTitleZh: string;
  translatedTitleEn: string | null;
  priceCny: number | null;
  seller: { externalSellerId: string; name: string } | null;
  category: string | null;
  images: string[];
  variants: ImportVariant[];
};

export type HttpDecodeResult =
  | { ok: true; listing: HttpListing }
  | {
      ok: false;
      code: "missing_listing" | "invalid_price" | "invalid_image" | "invalid_response";
    };

/**
 * A contract describes one verified provider API.
 * None are registered: a contract is added only after that provider's
 * documentation, authorization requirements, and response format are confirmed.
 * This file must not contain an invented marketplace endpoint.
 */
export type MarketplaceHttpContract = {
  slug: string;
  requestPath(identity: ImportIdentity): string;
  authorize(headers: Headers, credential: string): void;
  decode(payload: unknown, identity: ImportIdentity): HttpDecodeResult;
};

const verifiedContracts: readonly MarketplaceHttpContract[] = [];

export function verifiedHttpContract(slug: string) {
  return verifiedContracts.find((contract) => contract.slug === slug) ?? null;
}
