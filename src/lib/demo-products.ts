export type DemoProduct = {
  id: string;
  name: string;
  priceCny: number;
  qcCount: number;
  category: string;
};

/**
 * Sample cards for the homepage layout.
 * These are not real listings, prices, or warehouse photos.
 */
export const demoProducts: DemoProduct[] = [
  {
    id: "demo-001",
    name: "Demo Hoodie 01",
    priceCny: 168,
    qcCount: 14,
    category: "Hoodies",
  },
  {
    id: "demo-002",
    name: "Demo Sneaker 01",
    priceCny: 289,
    qcCount: 9,
    category: "Sneakers",
  },
  {
    id: "demo-003",
    name: "Demo Jacket 01",
    priceCny: 420,
    qcCount: 6,
    category: "Jackets",
  },
  {
    id: "demo-004",
    name: "Demo Pant 01",
    priceCny: 156,
    qcCount: 4,
    category: "Pants",
  },
  {
    id: "demo-005",
    name: "Demo Accessory 01",
    priceCny: 79,
    qcCount: 3,
    category: "Accessories",
  },
  {
    id: "demo-006",
    name: "Demo Hoodie 02",
    priceCny: 210,
    qcCount: 11,
    category: "Hoodies",
  },
  {
    id: "demo-007",
    name: "Demo Sneaker 02",
    priceCny: 345,
    qcCount: 7,
    category: "Sneakers",
  },
  {
    id: "demo-008",
    name: "Demo Jacket 02",
    priceCny: 510,
    qcCount: 5,
    category: "Jackets",
  },
];
