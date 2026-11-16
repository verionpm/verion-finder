import type { CategorySlug } from "@/lib/navigation";

export type DemoFrame = {
  id: string;
  label: string;
  variant: number;
};

export type DemoQcBatch = {
  id: string;
  size: string;
  weightGrams: number | null;
  inspectedOn: string | null;
  detailCount: number;
};

export type DemoSpec = {
  label: string;
  value: string;
};

export type DemoProduct = {
  id: string;
  name: string;
  priceCny: number;
  category: CategorySlug;
  seller: string;
  sizes: string[];
  colors: string[];
  specs: DemoSpec[];
  qcBatches: DemoQcBatch[];
};

/**
 * Demonstration catalog only.
 * Names, prices, sellers, QC photos, weights, and dates are samples.
 * They are not real listings or warehouse records.
 */
const apparelSizes = ["S", "M", "L", "XL"];
const shoeSizes = ["40", "41", "42", "43", "44"];

function batch(
  id: string,
  size: string,
  weightGrams: number | null,
  inspectedOn: string | null,
  detailCount: number,
): DemoQcBatch {
  return { id, size, weightGrams, inspectedOn, detailCount };
}

export const demoProducts: DemoProduct[] = [
  {
    id: "demo-001",
    name: "Demo Hoodie 01",
    priceCny: 168,
    category: "hoodies",
    seller: "Demo Seller North",
    sizes: apparelSizes,
    colors: ["Black", "Grey"],
    specs: [
      { label: "Material", value: "Sample fleece" },
      { label: "Fit", value: "Sample regular fit" },
    ],
    qcBatches: [
      batch("demo-001-a", "L", 640, "2026-02-11", 2),
      batch("demo-001-b", "M", null, null, 1),
    ],
  },
  {
    id: "demo-002",
    name: "Demo Sneaker 01",
    priceCny: 289,
    category: "sneakers",
    seller: "Demo Seller East",
    sizes: shoeSizes,
    colors: ["Black", "White"],
    specs: [
      { label: "Upper", value: "Sample textile" },
      { label: "Sole", value: "Sample rubber" },
    ],
    qcBatches: [batch("demo-002-a", "42", 780, "2026-01-20", 2)],
  },
  {
    id: "demo-003",
    name: "Demo Jacket 01",
    priceCny: 420,
    category: "jackets",
    seller: "Demo Seller West",
    sizes: apparelSizes,
    colors: ["Black", "Navy"],
    specs: [
      { label: "Shell", value: "Sample nylon" },
      { label: "Closure", value: "Sample zipper" },
    ],
    qcBatches: [
      batch("demo-003-a", "L", 890, "2026-03-01", 1),
      batch("demo-003-b", "XL", 910, null, 2),
    ],
  },
  {
    id: "demo-004",
    name: "Demo Pant 01",
    priceCny: 156,
    category: "pants",
    seller: "Demo Seller South",
    sizes: apparelSizes,
    colors: ["Grey", "Black"],
    specs: [
      { label: "Material", value: "Sample twill" },
      { label: "Fit", value: "Sample straight fit" },
    ],
    qcBatches: [batch("demo-004-a", "M", 410, "2026-02-02", 1)],
  },
  {
    id: "demo-005",
    name: "Demo Accessory 01",
    priceCny: 79,
    category: "accessories",
    seller: "Demo Seller North",
    sizes: ["One size"],
    colors: ["Black"],
    specs: [
      { label: "Material", value: "Sample canvas" },
      { label: "Type", value: "Sample cap" },
    ],
    qcBatches: [batch("demo-005-a", "One size", 180, "2026-01-08", 1)],
  },
  {
    id: "demo-006",
    name: "Demo Hoodie 02",
    priceCny: 210,
    category: "hoodies",
    seller: "Demo Seller East",
    sizes: apparelSizes,
    colors: ["White", "Grey"],
    specs: [
      { label: "Material", value: "Sample heavy fleece" },
      { label: "Fit", value: "Sample relaxed fit" },
    ],
    qcBatches: [batch("demo-006-a", "L", 700, null, 2)],
  },
  {
    id: "demo-007",
    name: "Demo Sneaker 02",
    priceCny: 345,
    category: "sneakers",
    seller: "Demo Seller West",
    sizes: shoeSizes,
    colors: ["Grey"],
    specs: [
      { label: "Upper", value: "Sample suede" },
      { label: "Sole", value: "Sample rubber" },
    ],
    qcBatches: [batch("demo-007-a", "43", 820, "2026-03-12", 2)],
  },
  {
    id: "demo-008",
    name: "Demo Jacket 02",
    priceCny: 510,
    category: "jackets",
    seller: "Demo Seller South",
    sizes: apparelSizes,
    colors: ["Black"],
    specs: [
      { label: "Shell", value: "Sample wool blend" },
      { label: "Lining", value: "Sample viscose" },
    ],
    qcBatches: [batch("demo-008-a", "M", 960, "2026-02-18", 1)],
  },
  {
    id: "demo-009",
    name: "Demo Hoodie 03",
    priceCny: 98,
    category: "hoodies",
    seller: "Demo Seller North",
    sizes: apparelSizes,
    colors: ["Black"],
    specs: [
      { label: "Material", value: "Sample light fleece" },
      { label: "Fit", value: "Sample regular fit" },
    ],
    qcBatches: [batch("demo-009-a", "S", 600, "2026-04-01", 1)],
  },
  {
    id: "demo-010",
    name: "Demo Hoodie 04",
    priceCny: 248,
    category: "hoodies",
    seller: "Demo Seller East",
    sizes: ["M", "L", "XL"],
    colors: ["Navy", "Grey"],
    specs: [
      { label: "Material", value: "Sample cotton blend" },
      { label: "Fit", value: "Sample boxy fit" },
    ],
    qcBatches: [batch("demo-010-a", "L", null, "2026-03-22", 2)],
  },
  {
    id: "demo-011",
    name: "Demo Hoodie 05",
    priceCny: 320,
    category: "hoodies",
    seller: "Demo Seller West",
    sizes: ["S", "M", "L"],
    colors: ["Black", "White"],
    specs: [
      { label: "Material", value: "Sample French terry" },
      { label: "Fit", value: "Sample oversized fit" },
    ],
    qcBatches: [batch("demo-011-a", "M", 680, null, 1)],
  },
  {
    id: "demo-012",
    name: "Demo Sneaker 03",
    priceCny: 129,
    category: "sneakers",
    seller: "Demo Seller South",
    sizes: ["39", "40", "41", "42", "43"],
    colors: ["White"],
    specs: [
      { label: "Upper", value: "Sample leather" },
      { label: "Sole", value: "Sample rubber" },
    ],
    qcBatches: [batch("demo-012-a", "41", 740, "2026-01-30", 1)],
  },
  {
    id: "demo-013",
    name: "Demo Sneaker 04",
    priceCny: 560,
    category: "sneakers",
    seller: "Demo Seller North",
    sizes: ["41", "42", "43", "44", "45"],
    colors: ["Black"],
    specs: [
      { label: "Upper", value: "Sample mesh" },
      { label: "Sole", value: "Sample foam" },
    ],
    qcBatches: [batch("demo-013-a", "44", 860, "2026-02-25", 2)],
  },
  {
    id: "demo-014",
    name: "Demo Jacket 03",
    priceCny: 275,
    category: "jackets",
    seller: "Demo Seller East",
    sizes: apparelSizes,
    colors: ["Grey"],
    specs: [
      { label: "Shell", value: "Sample cotton" },
      { label: "Closure", value: "Sample buttons" },
    ],
    qcBatches: [batch("demo-014-a", "L", 840, "2026-03-05", 1)],
  },
  {
    id: "demo-015",
    name: "Demo Jacket 04",
    priceCny: 640,
    category: "jackets",
    seller: "Demo Seller West",
    sizes: ["M", "L", "XL"],
    colors: ["Black", "Navy"],
    specs: [
      { label: "Shell", value: "Sample technical fabric" },
      { label: "Lining", value: "Sample quilt" },
    ],
    qcBatches: [batch("demo-015-a", "XL", 1020, null, 2)],
  },
  {
    id: "demo-016",
    name: "Demo Pant 02",
    priceCny: 99,
    category: "pants",
    seller: "Demo Seller South",
    sizes: ["S", "M", "L"],
    colors: ["Black"],
    specs: [
      { label: "Material", value: "Sample denim" },
      { label: "Fit", value: "Sample slim fit" },
    ],
    qcBatches: [batch("demo-016-a", "S", 390, "2026-04-04", 1)],
  },
  {
    id: "demo-017",
    name: "Demo Pant 03",
    priceCny: 188,
    category: "pants",
    seller: "Demo Seller North",
    sizes: apparelSizes,
    colors: ["Grey", "Navy"],
    specs: [
      { label: "Material", value: "Sample cargo cotton" },
      { label: "Fit", value: "Sample relaxed fit" },
    ],
    qcBatches: [batch("demo-017-a", "L", 450, null, 2)],
  },
  {
    id: "demo-018",
    name: "Demo Pant 04",
    priceCny: 260,
    category: "pants",
    seller: "Demo Seller East",
    sizes: ["M", "L", "XL"],
    colors: ["Black"],
    specs: [
      { label: "Material", value: "Sample wool blend" },
      { label: "Fit", value: "Sample tailored fit" },
    ],
    qcBatches: [batch("demo-018-a", "M", 470, "2026-02-14", 1)],
  },
  {
    id: "demo-019",
    name: "Demo Accessory 02",
    priceCny: 45,
    category: "accessories",
    seller: "Demo Seller West",
    sizes: ["One size"],
    colors: ["White", "Black"],
    specs: [
      { label: "Material", value: "Sample cotton" },
      { label: "Type", value: "Sample belt" },
    ],
    qcBatches: [batch("demo-019-a", "One size", null, null, 1)],
  },
  {
    id: "demo-020",
    name: "Demo Accessory 03",
    priceCny: 132,
    category: "accessories",
    seller: "Demo Seller South",
    sizes: ["One size"],
    colors: ["Grey"],
    specs: [
      { label: "Material", value: "Sample nylon" },
      { label: "Type", value: "Sample bag" },
    ],
    qcBatches: [batch("demo-020-a", "One size", 90, "2026-03-18", 2)],
  },
];

export function getProduct(id: string) {
  return demoProducts.find((product) => product.id === id);
}

export function qcPhotoCount(product: DemoProduct) {
  return product.qcBatches.reduce(
    (total, item) => total + 2 + item.detailCount,
    0,
  );
}

export function productViews(product: DemoProduct): DemoFrame[] {
  return ["Front view", "Side view", "Detail view"].map((label, index) => ({
    id: `${product.id}-view-${index + 1}`,
    label,
    variant: index,
  }));
}

export function qcFrames(item: DemoQcBatch): DemoFrame[] {
  const frames: DemoFrame[] = [
    { id: `${item.id}-front`, label: "Front", variant: 0 },
    { id: `${item.id}-back`, label: "Back", variant: 1 },
  ];

  for (let index = 0; index < item.detailCount; index += 1) {
    frames.push({
      id: `${item.id}-detail-${index + 1}`,
      label: `Detail ${index + 1}`,
      variant: 2 + index,
    });
  }

  return frames;
}
