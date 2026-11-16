import assert from "node:assert/strict";
import test from "node:test";

import { isAdminAppMetadata } from "../admin/role.ts";
import { isProductLinkAttempt, parseMarketplaceLink } from "./parse-link.ts";
import { findStoredProduct } from "./product-identity.ts";

const weidianId = "2830403013";
const taobaoId = "522968001275";
const offerId = "1057376718563";

test("parses a Weidian product link and drops tracking parameters", () => {
  const result = parseMarketplaceLink(
    `https://www.weidian.com/item.html?spider_token=abc&itemID=${weidianId}&wfr=copy`,
  );

  assert.deepEqual(result, {
    success: true,
    platform: "weidian",
    externalItemId: weidianId,
    canonicalUrl: `https://weidian.com/item.html?itemID=${weidianId}`,
  });
});

test("parses Weidian itemId casing and the short product path", () => {
  const query = parseMarketplaceLink(
    `https://shop.weidian.com/?itemId=${weidianId}`,
  );
  const path = parseMarketplaceLink(`https://weidian.com/i/${weidianId}`);

  assert.equal(query.success && query.externalItemId, weidianId);
  assert.equal(path.success && path.canonicalUrl, `https://weidian.com/item.html?itemID=${weidianId}`);
});

test("parses a Taobao detail link and drops tracking parameters", () => {
  const result = parseMarketplaceLink(
    `https://item.taobao.com/item.htm?ut_sk=copy&id=${taobaoId}&spm=a2159`,
  );

  assert.deepEqual(result, {
    success: true,
    platform: "taobao",
    externalItemId: taobaoId,
    canonicalUrl: `https://item.taobao.com/item.htm?id=${taobaoId}`,
  });
});

test("parses a 1688 offer link and a mobile offer path", () => {
  const desktop = parseMarketplaceLink(
    `https://detail.1688.com/offer/${offerId}.html?spm=a260k`,
  );
  const mobile = parseMarketplaceLink(`https://m.1688.com/offer/${offerId}.html`);

  assert.equal(desktop.success && desktop.platform, "1688");
  assert.equal(desktop.success && desktop.canonicalUrl, `https://detail.1688.com/offer/${offerId}.html`);
  assert.equal(mobile.success && mobile.externalItemId, offerId);
});

test("rejects an unsupported domain", () => {
  const result = parseMarketplaceLink("https://example.com/item.html?itemID=2830403013");
  assert.equal(result.success, false);
  if (!result.success) {
    assert.equal(result.code, "unsupported");
  }
});

test("rejects a malformed URL without throwing", () => {
  const result = parseMarketplaceLink("not a url");
  assert.equal(result.success, false);
  if (!result.success) {
    assert.equal(result.code, "malformed");
  }
});

test("rejects a marketplace link with no product id", () => {
  const result = parseMarketplaceLink("https://weidian.com/item.html?userid=431508863");
  assert.equal(result.success, false);
  if (!result.success) {
    assert.equal(result.code, "missing_item_id");
  }
});

test("rejects a fake domain that contains a marketplace name", () => {
  const suffix = parseMarketplaceLink(
    "https://weidian.com.evil.example/item.html?itemID=2830403013",
  );
  const lookalike = parseMarketplaceLink(
    "https://evilweidian.com/item.html?itemID=2830403013",
  );

  assert.equal(suffix.success, false);
  assert.equal(lookalike.success, false);
  if (!suffix.success && !lookalike.success) {
    assert.equal(suffix.code, "unsupported");
    assert.equal(lookalike.code, "unsupported");
  }
});

test("rejects private and local destinations", () => {
  const loopback = parseMarketplaceLink("https://127.0.0.1/item.htm?id=522968001275");
  const lan = parseMarketplaceLink("http://192.168.0.8/offer/1057376718563.html");
  const local = parseMarketplaceLink("https://localhost/item.htm?id=522968001275");
  const plainHttp = parseMarketplaceLink(
    "http://item.taobao.com/item.htm?id=522968001275",
  );

  for (const result of [loopback, lan, local, plainHttp]) {
    assert.equal(result.success, false);
    if (!result.success) {
      assert.equal(result.code, "unsafe_destination");
    }
  }
});

test("rejects an unknown shopping-agent link without reading a nested marketplace URL", () => {
  const result = parseMarketplaceLink(
    "https://kakobuy.com/item?url=https://weidian.com/item.html?itemID=2830403013",
  );

  assert.equal(result.success, false);
  if (!result.success) {
    assert.equal(result.code, "unsupported_agent");
  }
});

test("does not treat the same item id on two platforms as one product", () => {
  const products = [
    {
      id: "22222222-2222-4222-8222-222222222201",
      platform: "weidian",
      externalItemId: "2830403013",
      title: "Stored Weidian row",
      status: "draft",
    },
  ];

  assert.equal(
    findStoredProduct(products, "weidian", "2830403013")?.id,
    "22222222-2222-4222-8222-222222222201",
  );
  assert.equal(findStoredProduct(products, "taobao", "2830403013"), null);
  assert.equal(findStoredProduct(products, "weidian", "522968001275"), null);
});

test("a pasted marketplace URL is not treated as a keyword", () => {
  assert.equal(isProductLinkAttempt(`https://weidian.com/item.html?itemID=${weidianId}`), true);
  assert.equal(isProductLinkAttempt("weidian.com/item.html?itemID=2830403013"), true);
  assert.equal(isProductLinkAttempt("https://evil.example/item"), true);
  assert.equal(isProductLinkAttempt("weidian hoodie"), false);
  assert.equal(isProductLinkAttempt("1688 pants"), false);
});

test("administrator role comes only from app metadata", () => {
  assert.equal(isAdminAppMetadata({ role: "admin" }), true);
  assert.equal(isAdminAppMetadata({ role: "authenticated" }), false);
  assert.equal(isAdminAppMetadata({}), false);
  assert.equal(isAdminAppMetadata(null), false);
});
