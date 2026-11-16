import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { createImportAllocator, handlePublicImport, importLimits } from "./public-import.ts";

const identity = {
  platform: "weidian" as const,
  externalItemId: "2830403013",
  canonicalUrl: "https://weidian.com/item.html?itemID=2830403013",
};
const url = identity.canonicalUrl;

test("an existing published product is returned without a new job", async () => {
  const allocator = createImportAllocator({
    providerConfigured: true,
    identities: [{ product: { id: "product-1", status: "published" }, ...identity }],
  });
  const result = await handlePublicImport(url, {
    allowRequest: true,
    reserve: (item) => allocator.reserve(item),
  });

  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.outcome, "existing_product");
  }
  assert.equal(allocator.jobs.length, 0);
});

test("a missing product is queued once", async () => {
  const allocator = createImportAllocator({ providerConfigured: true, now: () => 1_000_000 });
  const result = await handlePublicImport(url, {
    allowRequest: true,
    reserve: (item) => allocator.reserve(item),
  });
  assert.equal(result.ok, true);
  if (result.ok && result.outcome === "queued") {
    assert.equal(result.status, "queued");
  }
  assert.equal(allocator.jobs.length, 1);
});

test("simultaneous requests share one active job", async () => {
  const allocator = createImportAllocator({ providerConfigured: true, now: () => 1_000_000 });
  const [first, second] = await Promise.all([
    handlePublicImport(url, { allowRequest: true, reserve: (item) => allocator.reserve(item) }),
    handlePublicImport(url, { allowRequest: true, reserve: (item) => allocator.reserve(item) }),
  ]);

  assert.equal(first.ok, true);
  assert.equal(second.ok, true);
  if (first.ok && second.ok && first.outcome !== "existing_product" && second.outcome !== "existing_product") {
    assert.equal(first.jobId, second.jobId);
  }
  assert.equal(allocator.jobs.length, 1);
});

test("unsupported and malformed URLs are rejected before a job", async () => {
  const allocator = createImportAllocator({ providerConfigured: true });
  const unsupported = await handlePublicImport("https://example.com/item/1", {
    allowRequest: true,
    reserve: (item) => allocator.reserve(item),
  });
  const malformed = await handlePublicImport("not a url", {
    allowRequest: true,
    reserve: (item) => allocator.reserve(item),
  });

  assert.deepEqual(unsupported, { ok: false, code: "unsupported" });
  assert.deepEqual(malformed, { ok: false, code: "malformed" });
  assert.equal(allocator.jobs.length, 0);
});

test("a missing provider does not queue an import", async () => {
  const allocator = createImportAllocator({ providerConfigured: false });
  const result = await handlePublicImport(url, {
    allowRequest: true,
    reserve: (item) => allocator.reserve(item),
  });
  assert.deepEqual(result, { ok: false, code: "provider_not_configured" });
  assert.equal(allocator.jobs.length, 0);
});

test("the active-job cap stops extra imports", async () => {
  const allocator = createImportAllocator({ providerConfigured: true, now: () => 1_000_000 });
  for (let index = 0; index < importLimits.maxActive; index += 1) {
    const id = String(100000 + index);
    await allocator.reserve({
      platform: "taobao",
      externalItemId: id,
      canonicalUrl: `https://item.taobao.com/item.htm?id=${id}`,
    });
  }
  const result = await handlePublicImport(url, {
    allowRequest: true,
    reserve: (item) => allocator.reserve(item),
  });
  assert.deepEqual(result, { ok: false, code: "limit_reached" });
});

test("public database access cannot write products or settle jobs", () => {
  const sql = readFileSync(
    new URL("../../../supabase/migrations/20261116194500_public_import_queue.sql", import.meta.url),
    "utf8",
  );
  const request = sql.slice(sql.indexOf("function public.request_product_import"), sql.indexOf("function public.public_import_job_status"));

  assert.match(sql, /revoke insert, update, delete, truncate on public\.products from anon, authenticated/);
  assert.match(sql, /revoke all on function public\.settle_product_import\(bigint, uuid, text, text, integer, uuid, jsonb\)\s*from public, anon, authenticated/);
  assert.match(sql, /grant execute on function public\.settle_product_import\(bigint, uuid, text, text, integer, uuid, jsonb\)\s*to service_role/);
  assert.match(sql, /create unique index import_jobs_one_active_identity/);
  assert.match(sql, /pgmq\.create\('product_import'\)/);
  assert.match(sql, /kind = 'live'/);
  assert.equal(request.includes("insert into public.products"), false);
  assert.match(request, /kind = 'live'/);
});
