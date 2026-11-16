import assert from "node:assert/strict";
import test from "node:test";

import { filterCatalog, parseCatalogQuery, priceBounds } from "./catalog.ts";
import {
  mapProduct,
  safeImageUrl,
  type CatalogProduct,
  type ProductRow,
} from "./product-record.ts";

function product(overrides: Partial<CatalogProduct>): CatalogProduct {
  return {
    id: "22222222-2222-4222-8222-222222222201",
    name: "Demo Hoodie 01",
    rawTitleZh: "演示卫衣",
    priceCny: 168,
    category: "hoodies",
    seller: "Demo Seller North",
    platform: "demo",
    externalItemId: "demo-hoodie-01",
    sizes: ["M"],
    colors: ["Black"],
    coverImageUrl: null,
    qcPhotoCount: 1,
    createdAt: "2026-01-01T00:00:00.000Z",
    batches: [],
    approvedLinks: [],
    ...overrides,
  };
}

test("price bounds match the catalog filters", () => {
  assert.deepEqual(priceBounds("under-100"), { min: null, max: 99.99 });
  assert.deepEqual(priceBounds("100-299"), { min: 100, max: 299 });
  assert.deepEqual(priceBounds("500-plus"), { min: 500, max: null });
});

test("keyword search requires every token", () => {
  const products = [
    product({ name: "Demo Hoodie 01", rawTitleZh: "演示卫衣" }),
    product({
      id: "22222222-2222-4222-8222-222222222202",
      name: "Demo Sneaker 01",
      category: "sneakers",
      priceCny: 289,
    }),
  ];

  const matched = filterCatalog(products, {
    q: "demo hoodie",
    category: "all",
    price: "any",
    sort: "featured",
  });

  assert.deepEqual(
    matched.map((item) => item.name),
    ["Demo Hoodie 01"],
  );
});

test("price and category filters narrow the list", () => {
  const products = [
    product({ priceCny: 79, category: "accessories", name: "Demo Accessory 01" }),
    product({
      id: "22222222-2222-4222-8222-222222222202",
      priceCny: 420,
      category: "jackets",
      name: "Demo Jacket 01",
      createdAt: "2026-01-02T00:00:00.000Z",
    }),
  ];

  const matched = filterCatalog(products, {
    q: "",
    category: "jackets",
    price: "300-499",
    sort: "price-desc",
  });

  assert.deepEqual(
    matched.map((item) => item.name),
    ["Demo Jacket 01"],
  );
});

test("catalog query parsing rejects unknown filters", () => {
  const query = parseCatalogQuery({
    q: "  black   hoodie ",
    category: "not-a-category",
    price: "free",
    sort: "popular",
  });

  assert.deepEqual(query, {
    q: "black   hoodie",
    category: "all",
    price: "any",
    sort: "featured",
  });
});

test("image and link URLs must be http or https", () => {
  assert.equal(safeImageUrl("https://example.invalid/photo.jpg"), "https://example.invalid/photo.jpg");
  assert.equal(safeImageUrl("javascript:alert(1)"), null);
  assert.equal(safeImageUrl("not a url"), null);
});

test("only approved http links are exposed", () => {
  const row: ProductRow = {
    id: "22222222-2222-4222-8222-222222222201",
    translated_title_en: "Demo Hoodie 01",
    raw_title_zh: "演示卫衣",
    category: "hoodies",
    price_cny: "168.00",
    cover_image_url: null,
    platform: "demo",
    external_item_id: "demo-hoodie-01",
    created_at: "2026-01-01T00:00:00.000Z",
    sellers: { name: "Demo Seller North" },
    product_variants: [{ size: "M", color: "Black" }],
    qc_batches: [
      {
        id: "33333333-3333-4333-8333-333333333301",
        weight_grams: null,
        inspected_at: null,
        source_agent: "demo",
        product_variants: null,
        qc_photos: [{ id: "44444444-4444-4444-8444-444444444401", display_order: 0 }],
      },
    ],
    product_links: [
      {
        agent_slug: "kakobuy",
        destination_url: "https://example.invalid/not-a-real-agent-link",
        verification_status: "pending",
      },
      {
        agent_slug: "litbuy",
        destination_url: "javascript:alert(1)",
        verification_status: "approved",
      },
    ],
  };

  const mapped = mapProduct(row);
  assert.equal(mapped.priceCny, 168);
  assert.equal(mapped.qcPhotoCount, 1);
  assert.deepEqual(mapped.approvedLinks, []);
});
