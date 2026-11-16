import assert from "node:assert/strict";
import test from "node:test";

import { readHttpProviderConfig, type HttpProviderConfig } from "./http-config.ts";
import type { HttpListing, MarketplaceHttpContract } from "./http-contract.ts";
import { createRequestLimiter, retrieveFromHttpProvider } from "./http-provider.ts";

const identity = {
  platform: "weidian" as const,
  externalItemId: "2830403013",
  canonicalUrl: "https://weidian.com/item.html?itemID=2830403013",
};

const config: HttpProviderConfig = {
  slug: "example-market",
  name: "Example Market",
  baseUrl: "https://api.example.test/catalog",
  credential: "super-secret-key",
  timeoutMs: 1_000,
  rateLimit: 5,
  rateWindowMs: 60_000,
};

function listing(overrides: Partial<HttpListing> = {}): HttpListing {
  return {
    platform: identity.platform,
    externalItemId: identity.externalItemId,
    rawTitleZh: "测试商品",
    translatedTitleEn: "Example listing",
    priceCny: 168,
    seller: { externalSellerId: "seller-1", name: "Example seller" },
    category: "hoodies",
    images: ["https://cdn.example.test/cover.jpg"],
    variants: [{ size: "M", color: "Black", skuIdentifier: "sku-1" }],
    ...overrides,
  };
}

function contract(decode: MarketplaceHttpContract["decode"]): MarketplaceHttpContract {
  return {
    slug: "example-market",
    requestPath(item) {
      return `items/${item.externalItemId}`;
    },
    authorize(headers, credential) {
      headers.set("authorization", `Bearer ${credential}`);
    },
    decode,
  };
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

test("a mocked provider response becomes labeled live data", async () => {
  const calls: { url: string; authorization: string | null }[] = [];
  const result = await retrieveFromHttpProvider({
    config,
    contract: contract(() => ({ ok: true, listing: listing() })),
    identity,
    now: () => Date.parse("2026-11-16T12:00:00.000Z"),
    limiter: createRequestLimiter(5, 60_000),
    fetchImpl: async (url, init) => {
      const headers = new Headers(init?.headers);
      calls.push({ url: String(url), authorization: headers.get("authorization") });
      return jsonResponse({ ok: true });
    },
  });

  assert.equal(result.ok, true);
  if (!result.ok) {
    return;
  }
  assert.equal(calls.length, 1);
  assert.equal(calls[0]?.url, "https://api.example.test/catalog/items/2830403013");
  assert.equal(calls[0]?.authorization, "Bearer super-secret-key");
  assert.equal(calls[0]?.url.includes("super-secret-key"), false);
  assert.equal(result.product.kind, "live");
  assert.equal(result.product.providerSlug, "example-market");
  assert.match(result.product.label, /live listing/i);
  assert.equal(/mock/i.test(result.product.label), false);
  assert.equal(result.product.priceCny, 168);
  assert.equal(result.product.images[0]?.url, "https://cdn.example.test/cover.jpg");
  assert.equal(JSON.stringify(result.product).includes("super-secret-key"), false);
});

test("provider failures do not reveal the credential", async () => {
  const cases: { status: number; message: RegExp; calls: number }[] = [
    { status: 401, message: /rejected the credentials/i, calls: 1 },
    { status: 404, message: /no listing/i, calls: 1 },
    { status: 429, message: /rate limit/i, calls: 1 },
    { status: 503, message: /unavailable/i, calls: 1 },
  ];

  for (const item of cases) {
    let calls = 0;
    const result = await retrieveFromHttpProvider({
      config,
      contract: contract(() => ({ ok: false, code: "invalid_response" })),
      identity,
      limiter: createRequestLimiter(5, 60_000),
      fetchImpl: async () => {
        calls += 1;
        return jsonResponse({ error: "super-secret-key" }, item.status);
      },
    });
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.match(result.message, item.message);
      assert.equal(result.message.includes("super-secret-key"), false);
    }
    assert.equal(calls, item.calls);
  }
});

test("invalid listings and transport failures are rejected", async () => {
  const invalidPrice = await retrieveFromHttpProvider({
    config,
    contract: contract(() => ({ ok: true, listing: listing({ priceCny: -1 }) })),
    identity,
    limiter: createRequestLimiter(5, 60_000),
    fetchImpl: async () => jsonResponse({ price: -1 }),
  });
  const invalidImage = await retrieveFromHttpProvider({
    config,
    contract: contract(() => ({
      ok: true,
      listing: listing({ images: ["https://127.0.0.1/photo.jpg"] }),
    })),
    identity,
    limiter: createRequestLimiter(5, 60_000),
    fetchImpl: async () => jsonResponse({ image: "https://127.0.0.1/photo.jpg" }),
  });
  const missing = await retrieveFromHttpProvider({
    config,
    contract: contract(() => ({ ok: false, code: "missing_listing" })),
    identity,
    limiter: createRequestLimiter(5, 60_000),
    fetchImpl: async () => jsonResponse({ listing: null }),
  });
  const html = await retrieveFromHttpProvider({
    config,
    contract: contract(() => ({ ok: false, code: "invalid_response" })),
    identity,
    limiter: createRequestLimiter(5, 60_000),
    fetchImpl: async () => new Response("<html></html>", { status: 200, headers: { "content-type": "text/html" } }),
  });
  const down = await retrieveFromHttpProvider({
    config,
    contract: contract(() => ({ ok: false, code: "invalid_response" })),
    identity,
    limiter: createRequestLimiter(5, 60_000),
    fetchImpl: async () => {
      throw new TypeError("network down");
    },
  });

  assert.equal(invalidPrice.ok, false);
  assert.equal(invalidImage.ok, false);
  assert.equal(missing.ok, false);
  assert.equal(html.ok, false);
  assert.equal(down.ok, false);
  if (!invalidPrice.ok && !invalidImage.ok && !missing.ok && !html.ok && !down.ok) {
    assert.match(invalidPrice.message, /price/i);
    assert.match(invalidImage.message, /image/i);
    assert.match(missing.message, /no listing/i);
    assert.match(html.message, /not valid/i);
    assert.match(down.message, /unavailable/i);
  }
});

test("the local rate limit and timeout stop further provider work", async () => {
  let calls = 0;
  const limiter = createRequestLimiter(1, 60_000, () => 1_000);
  const fetchImpl = async () => {
    calls += 1;
    return jsonResponse({});
  };
  const adapter = contract(() => ({ ok: true, listing: listing() }));
  const first = await retrieveFromHttpProvider({ config, contract: adapter, identity, limiter, fetchImpl });
  const second = await retrieveFromHttpProvider({ config, contract: adapter, identity, limiter, fetchImpl });

  assert.equal(first.ok, true);
  assert.equal(second.ok, false);
  if (!second.ok) {
    assert.match(second.message, /local import rate limit/i);
  }
  assert.equal(calls, 1);

  const timedOut = await retrieveFromHttpProvider({
    config: { ...config, timeoutMs: 20 },
    contract: adapter,
    identity,
    limiter: createRequestLimiter(5, 60_000),
    fetchImpl: (_url, init) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => {
          const error = new Error("timed out");
          error.name = "TimeoutError";
          reject(error);
        });
      }),
  });
  assert.equal(timedOut.ok, false);
  if (!timedOut.ok) {
    assert.match(timedOut.message, /did not respond in time/i);
  }
});

test("unsafe request paths are not fetched", async () => {
  let calls = 0;
  const result = await retrieveFromHttpProvider({
    config,
    contract: {
      ...contract(() => ({ ok: true, listing: listing() })),
      requestPath: () => `items/${config.credential}`,
    },
    identity,
    limiter: createRequestLimiter(5, 60_000),
    fetchImpl: async () => {
      calls += 1;
      return jsonResponse({});
    },
  });

  assert.equal(result.ok, false);
  assert.equal(calls, 0);
});

test("incomplete or unsafe provider configuration is rejected", () => {
  const missing = readHttpProviderConfig({
    IMPORT_PROVIDER: "example-market",
    IMPORT_PROVIDER_BASE_URL: "https://api.example.test",
  });
  const http = readHttpProviderConfig({
    IMPORT_PROVIDER: "example-market",
    IMPORT_PROVIDER_BASE_URL: "http://api.example.test",
    IMPORT_PROVIDER_API_KEY: "super-secret-key",
  });
  const local = readHttpProviderConfig({
    IMPORT_PROVIDER: "example-market",
    IMPORT_PROVIDER_BASE_URL: "https://user:super-secret-key@127.0.0.1",
    IMPORT_PROVIDER_API_KEY: "super-secret-key",
  });
  const ready = readHttpProviderConfig({
    IMPORT_PROVIDER: "example-market",
    IMPORT_PROVIDER_BASE_URL: "https://api.example.test/catalog",
    IMPORT_PROVIDER_API_KEY: "super-secret-key",
  });

  assert.equal(missing.status, "invalid");
  assert.equal(http.status, "invalid");
  assert.equal(local.status, "invalid");
  assert.equal(ready.status, "ready");
  for (const result of [missing, http, local]) {
    if (result.status === "invalid") {
      assert.equal(result.message.includes("super-secret-key"), false);
    }
  }
  if (ready.status === "ready") {
    assert.equal(ready.config.timeoutMs, 8_000);
    assert.equal(ready.config.rateLimit, 30);
    assert.equal(ready.config.rateWindowMs, 60_000);
  }
});
