import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { createClient } from "@supabase/supabase-js";

function publicEnv() {
  const text = readFileSync(new URL("../../../.env.local", import.meta.url), "utf8");
  const values = new Map<string, string>();

  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) {
      continue;
    }
    const separator = trimmed.indexOf("=");
    if (separator === -1) {
      continue;
    }
    values.set(trimmed.slice(0, separator), trimmed.slice(separator + 1));
  }

  const url = values.get("NEXT_PUBLIC_SUPABASE_URL");
  const key = values.get("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");
  assert.ok(url, "NEXT_PUBLIC_SUPABASE_URL is missing from .env.local");
  assert.ok(key, "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY is missing from .env.local");
  return { url, key };
}

test("anonymous visitors can read products and cannot write them", async () => {
  const { url, key } = publicEnv();
  const supabase = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const read = await supabase.from("products").select("id").limit(1);
  assert.equal(
    read.error,
    null,
    read.error
      ? `Public read failed (${read.error.code ?? "unknown"}): ${read.error.message}. Run supabase/migrations/20261116185100_create_catalog.sql in the Supabase SQL editor.`
      : "",
  );
  assert.ok(Array.isArray(read.data));

  const marker = `unauthorized-${Date.now()}`;
  const write = await supabase.from("products").insert({
    seller_id: "00000000-0000-4000-8000-000000000099",
    platform: "demo",
    external_item_id: marker,
    raw_title_zh: "未授权",
    translated_title_en: marker,
    category: "hoodies",
    price_cny: 1,
  });

  assert.ok(write.error, "anonymous insert must be rejected");
  const message = write.error.message.toLowerCase();
  assert.ok(
    write.error.code === "42501" ||
      message.includes("row-level security") ||
      message.includes("permission denied"),
    `anonymous insert was not denied by database security (${write.error.code ?? "unknown"}): ${write.error.message}`,
  );

  const inserted = await supabase
    .from("products")
    .select("id")
    .eq("external_item_id", marker);
  assert.equal(inserted.error, null);
  assert.equal(inserted.data?.length ?? 0, 0);

  const before = await supabase
    .from("products")
    .select("id", { count: "exact", head: true });
  assert.equal(before.error, null);

  const update = await supabase
    .from("products")
    .update({ translated_title_en: marker })
    .not("id", "is", null)
    .select("id");
  if (!update.error) {
    assert.equal(update.data?.length ?? 0, 0);
  }

  const renamed = await supabase
    .from("products")
    .select("id")
    .eq("translated_title_en", marker);
  assert.equal(renamed.error, null);
  assert.equal(renamed.data?.length ?? 0, 0);

  const remove = await supabase.from("products").delete().not("id", "is", null);
  if (!remove.error) {
    const after = await supabase
      .from("products")
      .select("id", { count: "exact", head: true });
    assert.equal(after.error, null);
    assert.equal(after.count, before.count);
  }
});
