import assert from "node:assert/strict";
import test from "node:test";

import type { ProviderProduct } from "./types.ts";
import { maxImportAttempts, processQueuedImport, retryDelaySeconds, type SettleAction } from "./worker-step.ts";

const hosts = ["cdn.example.test"];

function listing(overrides: Partial<ProviderProduct> = {}): ProviderProduct {
  return {
    kind: "live",
    providerSlug: "example-market",
    platform: "weidian",
    externalItemId: "2830403013",
    rawTitleZh: "测试商品",
    translatedTitleEn: "Example listing",
    priceCny: 168,
    currency: "CNY",
    seller: { externalSellerId: "seller-1", name: "Example seller" },
    category: "hoodies",
    images: [{ url: "https://cdn.example.test/cover.jpg" }],
    variants: [],
    sourceUrl: "https://weidian.com/item.html?itemID=2830403013",
    retrievedAt: "2026-11-16T12:00:00.000Z",
    label: "Live listing from Example Market.",
    ...overrides,
  };
}

async function settleOnce(input: Omit<Parameters<typeof processQueuedImport>[0], "settle">) {
  const actions: SettleAction[] = [];
  const action = await processQueuedImport({
    ...input,
    settle: async (next) => {
      actions.push(next);
    },
  });
  return { action, actions };
}

test("a valid live listing is published without changing an existing product", async () => {
  let retrieved = false;
  const published = await settleOnce({
    attempt: 1,
    providerConfigured: true,
    imageHosts: hosts,
    findProduct: async () => null,
    retrieve: async () => {
      retrieved = true;
      return { ok: true, product: listing() };
    },
  });
  const existing = await settleOnce({
    attempt: 1,
    providerConfigured: true,
    imageHosts: hosts,
    findProduct: async () => ({ id: "product-1", status: "published" }),
    retrieve: async () => {
      throw new Error("existing products must not call the provider");
    },
  });

  assert.equal(retrieved, true);
  assert.equal(published.action.status, "completed");
  if (published.action.status === "completed" && "listing" in published.action && published.action.listing) {
    assert.equal(published.action.listing.priceCny, 168);
    assert.equal(published.action.listing.providerSlug, "example-market");
  } else {
    assert.fail("expected a listing to publish");
  }
  assert.deepEqual(existing.action, { status: "completed", productId: "product-1" });
});

test("invalid metadata and mock data are not published", async () => {
  const invalid = await settleOnce({
    attempt: 1,
    providerConfigured: true,
    imageHosts: hosts,
    findProduct: async () => null,
    retrieve: async () => ({ ok: true, product: listing({ translatedTitleEn: null, priceCny: null }) }),
  });
  const mock = await settleOnce({
    attempt: 1,
    providerConfigured: true,
    imageHosts: hosts,
    findProduct: async () => null,
    retrieve: async () => ({
      ok: true,
      product: listing({ kind: "mock", providerSlug: "mock", label: "Mock development data." }),
    }),
  });

  assert.deepEqual(invalid.action, { status: "needs_review", errorCode: "invalid_metadata" });
  assert.deepEqual(mock.action, { status: "failed", errorCode: "mock_rejected" });
});

test("provider timeout and rate limit retry, then stop", async () => {
  const timeout = await settleOnce({
    attempt: 1,
    providerConfigured: true,
    imageHosts: hosts,
    findProduct: async () => null,
    retrieve: async () => ({ ok: false, message: "The provider did not respond in time." }),
  });
  const limited = await settleOnce({
    attempt: 2,
    providerConfigured: true,
    imageHosts: hosts,
    findProduct: async () => null,
    retrieve: async () => ({ ok: false, message: "The provider rate limit was reached. Try again later." }),
  });
  const exhausted = await settleOnce({
    attempt: maxImportAttempts,
    providerConfigured: true,
    imageHosts: hosts,
    findProduct: async () => null,
    retrieve: async () => ({ ok: false, message: "The provider is unavailable." }),
  });

  assert.equal(timeout.action.status, "queued");
  if (timeout.action.status === "queued") {
    assert.equal(timeout.action.errorCode, "provider_timeout");
    assert.equal(timeout.action.delaySeconds, retryDelaySeconds(1));
  }
  assert.equal(limited.action.status, "queued");
  if (limited.action.status === "queued") {
    assert.equal(limited.action.errorCode, "provider_rate_limited");
    assert.equal(limited.action.delaySeconds, retryDelaySeconds(2));
  }
  assert.deepEqual(exhausted.action, { status: "failed", errorCode: "provider_unavailable" });
});

test("a missing provider and a missing listing do not publish", async () => {
  let retrieved = false;
  const missingProvider = await settleOnce({
    attempt: 1,
    providerConfigured: false,
    imageHosts: hosts,
    findProduct: async () => null,
    retrieve: async () => {
      retrieved = true;
      return { ok: true, product: listing() };
    },
  });
  const missingListing = await settleOnce({
    attempt: 1,
    providerConfigured: true,
    imageHosts: hosts,
    findProduct: async () => null,
    retrieve: async () => ({ ok: false, message: "The provider has no listing for this product." }),
  });

  assert.equal(retrieved, false);
  assert.deepEqual(missingProvider.action, { status: "failed", errorCode: "provider_not_configured" });
  assert.deepEqual(missingListing.action, { status: "failed", errorCode: "product_not_found" });
});

test("retry delays stay bounded", () => {
  assert.equal(retryDelaySeconds(1), 15);
  assert.equal(retryDelaySeconds(2), 30);
  assert.equal(retryDelaySeconds(5), 240);
  assert.equal(retryDelaySeconds(8), 300);
});
