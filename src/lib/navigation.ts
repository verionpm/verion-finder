export const mainNav = [
  { href: "/discover", label: "Discover" },
  { href: "/qc-finder", label: "QC Finder" },
  { href: "/image-search", label: "Image Search" },
  { href: "/categories", label: "Categories" },
] as const;

export const legalNav = [
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
  { href: "/affiliate-disclosure", label: "Affiliate disclosure" },
] as const;

export const categories = [
  {
    slug: "hoodies",
    label: "Hoodies",
    description: "Sweatshirts and fleece layers.",
  },
  {
    slug: "sneakers",
    label: "Sneakers",
    description: "Everyday and sport footwear.",
  },
  {
    slug: "jackets",
    label: "Jackets",
    description: "Outerwear and lighter coats.",
  },
  {
    slug: "pants",
    label: "Pants",
    description: "Trousers, denim, and cargos.",
  },
  {
    slug: "accessories",
    label: "Accessories",
    description: "Bags, caps, and small goods.",
  },
] as const;

export type CategorySlug = (typeof categories)[number]["slug"];

export function getCategory(slug: string) {
  return categories.find((category) => category.slug === slug);
}
