import assert from "node:assert/strict";
import test from "node:test";

import { buildApprovedImport } from "./approved.ts";
import { mockProvider } from "./mock-provider.ts";
import { assertAdmin, assertMockApproval, planApprovedImport, publicImportError } from "./plan.ts";
import { importAvailability, retrieveForImport } from "./registry.ts";
import { validateProviderProduct } from "./validate-provider.ts";

const identity = {
  platform: "weidian" as const,
  externalItemId: "2830403013",
  canonicalUrl: "https://weidian.com/item.html?itemID=2830403013",
};

test("mock preview is labeled and matches the requested product", async () => {
  const retrieved = await retrieveForImport("mock", identity, { NODE_ENV: "development" });
  assert.equal(retrieved.ok, true);
  if (!retrieved.ok) {
    return;
  }

  const validated = validateProviderProduct(retrieved.product, identity);
  assert.equal(validated.ok, true);
  if (validated.ok) {
    assert.equal(validated.product.kind, "mock");
    assert.match(validated.product.label, /not a live marketplace listing/i);
    assert.equal(validated.product.platform, "weidian");
    assert.equal(validated.product.images.length, 0);
  }
});

test("missing live provider does not retrieve marketplace data", async () => {
  const result = await retrieveForImport("live", identity, {});
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.match(result.message, /unavailable|not implemented/i);
  }
});

test("invalid provider responses are rejected", async () => {
  const product = await mockProvider.retrieve(identity);
  const mismatched = validateProviderProduct(
    { ...product, platform: "taobao" },
    identity,
  );
  const live = validateProviderProduct({ ...product, kind: "live" }, identity);
  const image = validateProviderProduct(
    { ...product, images: [{ url: "https://127.0.0.1/photo.jpg" }] },
    identity,
    ["127.0.0.1"],
  );

  assert.equal(mismatched.ok, false);
  assert.equal(live.ok, false);
  assert.equal(image.ok, false);
});

test("an existing product is not inserted again", () => {
  assert.deepEqual(planApprovedImport(null), { action: "insert" });
  assert.deepEqual(planApprovedImport({ status: "draft" }), { action: "update_draft" });
  const published = planApprovedImport({ status: "published" });
  assert.equal(published.action, "reject");
});

test("import actions require an administrator", () => {
  assert.equal(assertAdmin("anonymous").ok, false);
  assert.equal(assertAdmin("forbidden").ok, false);
  assert.equal(assertAdmin("admin").ok, true);
});

test("database failures stay free of secrets", () => {
  assert.match(
    publicImportError("Could not find the function public.save_approved_import"),
    /import migration/i,
  );
  assert.equal(
    publicImportError("request failed with api_key sb_secret_example"),
    "The import could not be saved.",
  );
});

test("an approved import is a draft payload for the same identity", () => {
  const approved = buildApprovedImport({
    platform: identity.platform,
    externalItemId: identity.externalItemId,
    sourceUrl: identity.canonicalUrl,
    rawTitleZh: "模拟开发商品",
    translatedTitleEn: "Mock development listing",
    category: "hoodies",
    priceCny: "168.00",
    coverImageUrl: "",
    sellerExternalId: "mock-development-seller",
    sellerName: "Mock development seller",
    variants: [{ size: "Sample", color: "Sample", skuIdentifier: "mock-sku" }],
    retrievedAt: new Date().toISOString(),
  });

  assert.equal(approved.ok, true);
  if (approved.ok) {
    assert.equal(approved.value.providerSlug, "mock");
    assert.equal(approved.value.externalItemId, identity.externalItemId);
    assert.equal(approved.value.coverImageUrl, null);
  }
});

test("production does not retrieve mock data", async () => {
  const result = await retrieveForImport("mock", identity, { NODE_ENV: "production" });
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.match(result.message, /local development/i);
  }
});

test("a configured provider does not send a request before its contract is verified", async () => {
  const env = {
    IMPORT_PROVIDER: "example-market",
    IMPORT_PROVIDER_NAME: "Example Market",
    IMPORT_PROVIDER_BASE_URL: "https://api.example.test/catalog",
    IMPORT_PROVIDER_API_KEY: "super-secret-key",
  };
  let called = false;
  const original = globalThis.fetch;
  globalThis.fetch = async () => {
    called = true;
    return new Response("{}", { status: 200, headers: { "content-type": "application/json" } });
  };

  try {
    const availability = importAvailability(env);
    const result = await retrieveForImport("example-market", identity, env);
    assert.equal(availability.liveReady, false);
    assert.equal(availability.providerSlug, "example-market");
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.match(result.message, /not been verified/i);
      assert.equal(result.message.includes("super-secret-key"), false);
      assert.equal(result.message.includes("api.example.test"), false);
    }
    assert.equal(called, false);
  } finally {
    globalThis.fetch = original;
  }
});

test("live data is kept distinct from mock data", async () => {
  const product = await mockProvider.retrieve(identity);
  const live = validateProviderProduct(
    {
      ...product,
      kind: "live",
      providerSlug: "example-market",
      label: "Live listing from Example Market.",
    },
    identity,
  );
  const disguised = validateProviderProduct(
    { ...product, kind: "live", providerSlug: "example-market" },
    identity,
  );

  assert.equal(live.ok, true);
  assert.equal(disguised.ok, false);
  assert.equal(assertMockApproval("mock").ok, true);
  assert.equal(assertMockApproval("live").ok, false);
});

test("approving the same identity twice plans one update instead of a second insert", () => {
  const first = planApprovedImport(null);
  const second = planApprovedImport({ status: "draft" });
  assert.equal(first.action, "insert");
  assert.equal(second.action, "update_draft");
});
