import { isPublicHostname } from "./images.ts";
import type { HttpProviderConfig } from "./http-config.ts";
import type { HttpListing, MarketplaceHttpContract } from "./http-contract.ts";
import type { ImportIdentity, ProviderProduct } from "./types.ts";

const categories = new Set(["hoodies", "sneakers", "jackets", "pants", "accessories"]);
const maxBody = 100_000;
const pathPattern = /^[a-zA-Z0-9._~/-]+$/;

export type HttpRetrieval =
  | { ok: true; product: ProviderProduct }
  | { ok: false; message: string };

export function createRequestLimiter(
  limit: number,
  windowMs: number,
  now: () => number = Date.now,
) {
  const hits: number[] = [];
  return {
    allow() {
      const time = now();
      while (hits.length > 0 && hits[0]! <= time - windowMs) {
        hits.shift();
      }
      if (hits.length >= limit) {
        return false;
      }
      hits.push(time);
      return true;
    },
  };
}

export async function retrieveFromHttpProvider(input: {
  config: HttpProviderConfig;
  contract: MarketplaceHttpContract;
  identity: ImportIdentity;
  fetchImpl?: typeof fetch;
  limiter?: { allow(): boolean };
  now?: () => number;
}): Promise<HttpRetrieval> {
  const { config, contract, identity } = input;
  if (contract.slug !== config.slug) {
    return { ok: false, message: "The provider response contract does not match this configuration." };
  }
  if (!config.credential) {
    return { ok: false, message: "The live provider configuration is missing: API credential." };
  }

  const limiter = input.limiter ?? sharedLimiter(config);
  if (!limiter.allow()) {
    return {
      ok: false,
      message: "The local import rate limit was reached. No marketplace request was sent.",
    };
  }

  const target = requestUrl(config, contract.requestPath(identity));
  if (!target) {
    return { ok: false, message: "The provider request path is not valid. No marketplace request was sent." };
  }
  if (target.includes(config.credential)) {
    return { ok: false, message: "The provider credential is not valid." };
  }

  const headers = new Headers({ accept: "application/json" });
  contract.authorize(headers, config.credential);

  const fetchImpl = input.fetchImpl ?? fetch;
  let response: Response;
  try {
    response = await fetchImpl(target, {
      method: "GET",
      headers,
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(config.timeoutMs),
    });
  } catch (error) {
    if (isTimeout(error)) {
      return { ok: false, message: "The provider did not respond in time." };
    }
    return { ok: false, message: "The provider is unavailable." };
  }

  const status = statusFailure(response.status);
  if (status) {
    return status;
  }

  const type = response.headers.get("content-type") ?? "";
  if (type && !type.toLowerCase().includes("json")) {
    return { ok: false, message: "The provider response was not valid." };
  }

  const length = Number(response.headers.get("content-length") ?? "0");
  if (Number.isFinite(length) && length > maxBody) {
    return { ok: false, message: "The provider response was not valid." };
  }

  const body = await response.text();
  if (!body || body.length > maxBody || body.includes(config.credential)) {
    return { ok: false, message: "The provider response was not valid." };
  }

  let payload: unknown;
  try {
    payload = JSON.parse(body);
  } catch {
    return { ok: false, message: "The provider response was not valid." };
  }

  const decoded = contract.decode(payload, identity);
  if (!decoded.ok) {
    return { ok: false, message: decodeMessage(decoded.code) };
  }

  const product = acceptListing(
    decoded.listing,
    identity,
    config,
    (input.now ?? Date.now)(),
  );
  if (!product.ok) {
    return product;
  }
  if (JSON.stringify(product.product).includes(config.credential)) {
    return { ok: false, message: "The provider response was not valid." };
  }

  return product;
}

const limiters = new Map<string, { allow(): boolean }>();

function sharedLimiter(config: HttpProviderConfig) {
  const key = `${config.slug}:${config.rateLimit}:${config.rateWindowMs}`;
  const existing = limiters.get(key);
  if (existing) {
    return existing;
  }
  const created = createRequestLimiter(config.rateLimit, config.rateWindowMs);
  limiters.set(key, created);
  return created;
}

function requestUrl(config: HttpProviderConfig, path: string) {
  if (!path || path.startsWith("/") || path.includes("..") || !pathPattern.test(path)) {
    return null;
  }

  const base = new URL(`${config.baseUrl}/`);
  const url = new URL(path, base);
  if (url.origin !== base.origin || url.username || url.password || url.search || url.hash) {
    return null;
  }
  if (!url.pathname.startsWith(base.pathname)) {
    return null;
  }
  return url.toString();
}

function statusFailure(status: number): HttpRetrieval | null {
  if (status === 401 || status === 403) {
    return { ok: false, message: "The provider rejected the credentials." };
  }
  if (status === 404) {
    return { ok: false, message: "The provider has no listing for this product." };
  }
  if (status === 429) {
    return { ok: false, message: "The provider rate limit was reached. Try again later." };
  }
  if (status === 408 || status >= 500) {
    return { ok: false, message: "The provider is unavailable." };
  }
  if (status !== 200) {
    return { ok: false, message: "The provider response was not valid." };
  }
  return null;
}

function decodeMessage(code: "missing_listing" | "invalid_price" | "invalid_image" | "invalid_response") {
  if (code === "missing_listing") {
    return "The provider has no listing for this product.";
  }
  if (code === "invalid_price") {
    return "The provider price is not valid.";
  }
  if (code === "invalid_image") {
    return "A provider image URL is not valid.";
  }
  return "The provider response was not valid.";
}

function acceptListing(
  listing: HttpListing,
  identity: ImportIdentity,
  config: HttpProviderConfig,
  now: number,
): HttpRetrieval {
  if (listing.platform !== identity.platform || listing.externalItemId !== identity.externalItemId) {
    return { ok: false, message: "The provider response does not match this product." };
  }

  const title = listing.rawTitleZh.trim();
  const translated = listing.translatedTitleEn?.trim() || null;
  if (
    !title ||
    title.length > 200 ||
    (translated && translated.length > 200) ||
    listing.images.length > 8 ||
    listing.variants.length > 20 ||
    listing.variants.some((variant) =>
      [variant.size, variant.color, variant.skuIdentifier].some(
        (value) => value !== null && value.trim().length > 80,
      ),
    )
  ) {
    return { ok: false, message: "The provider response was not valid." };
  }

  if (
    listing.priceCny !== null &&
    (!Number.isFinite(listing.priceCny) || listing.priceCny < 0 || listing.priceCny > 9_999_999)
  ) {
    return { ok: false, message: "The provider price is not valid." };
  }

  const images: { url: string }[] = [];
  for (const image of listing.images) {
    const url = publicImageUrl(image);
    if (!url) {
      return { ok: false, message: "A provider image URL is not valid." };
    }
    images.push({ url });
  }

  const seller = listing.seller
    ? {
        externalSellerId: listing.seller.externalSellerId.trim(),
        name: listing.seller.name.trim(),
      }
    : null;
  if (
    seller &&
    (!seller.externalSellerId ||
      seller.externalSellerId.length > 80 ||
      !seller.name ||
      seller.name.length > 120)
  ) {
    return { ok: false, message: "The provider response was not valid." };
  }

  const category = listing.category && categories.has(listing.category) ? listing.category : null;
  const product: ProviderProduct = {
    kind: "live",
    providerSlug: config.slug,
    platform: identity.platform,
    externalItemId: identity.externalItemId,
    rawTitleZh: title,
    translatedTitleEn: translated,
    priceCny: listing.priceCny,
    currency: "CNY",
    seller,
    category,
    images,
    variants: listing.variants,
    sourceUrl: identity.canonicalUrl,
    retrievedAt: new Date(now).toISOString(),
    label: `Live listing from ${config.name}.`,
  };

  if (product.label.toLowerCase().includes("mock") || product.providerSlug === "mock") {
    return { ok: false, message: "Live provider data must be labeled as live and cannot use mock data." };
  }

  return { ok: true, product };
}

function publicImageUrl(value: string) {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.username || url.password || url.port || !isPublicHostname(url.hostname)) {
    return null;
  }
  return url.toString();
}

function isTimeout(error: unknown) {
  return error instanceof Error && (error.name === "AbortError" || error.name === "TimeoutError");
}
