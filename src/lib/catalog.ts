import { getCategory } from "./navigation.ts";
import { categoryLabel, type CatalogProduct } from "./product-record.ts";

export const priceFilters = [
  { id: "any", label: "Any price" },
  { id: "under-100", label: "Under ¥100" },
  { id: "100-299", label: "¥100–299" },
  { id: "300-499", label: "¥300–499" },
  { id: "500-plus", label: "¥500+" },
] as const;

export const sortOptions = [
  { id: "featured", label: "Featured" },
  { id: "price-asc", label: "Price: low to high" },
  { id: "price-desc", label: "Price: high to low" },
  { id: "qc", label: "Most QC photos" },
  { id: "name", label: "Name" },
] as const;

export type PriceFilter = (typeof priceFilters)[number]["id"];
export type SortOption = (typeof sortOptions)[number]["id"];

export type CatalogQuery = {
  q: string;
  category: string;
  price: PriceFilter;
  sort: SortOption;
};

type SearchParamValue = string | string[] | undefined;

function first(value: SearchParamValue) {
  const raw = Array.isArray(value) ? value[0] : value;
  return raw?.trim() ?? "";
}

function isPriceFilter(value: string): value is PriceFilter {
  return priceFilters.some((filter) => filter.id === value);
}

function isSortOption(value: string): value is SortOption {
  return sortOptions.some((option) => option.id === value);
}

export function parseCatalogQuery(params: {
  q?: SearchParamValue;
  category?: SearchParamValue;
  price?: SearchParamValue;
  sort?: SearchParamValue;
}): CatalogQuery {
  const category = first(params.category);
  const price = first(params.price);
  const sort = first(params.sort);

  return {
    q: first(params.q),
    category: getCategory(category) ? category : "all",
    price: isPriceFilter(price) ? price : "any",
    sort: isSortOption(sort) ? sort : "featured",
  };
}

export function catalogHref(
  query: CatalogQuery,
  patch: Partial<CatalogQuery> = {},
) {
  const next = { ...query, ...patch };
  const params = new URLSearchParams();

  if (next.q) {
    params.set("q", next.q);
  }
  if (next.category !== "all") {
    params.set("category", next.category);
  }
  if (next.price !== "any") {
    params.set("price", next.price);
  }
  if (next.sort !== "featured") {
    params.set("sort", next.sort);
  }

  const search = params.toString();
  return search ? `/discover?${search}` : "/discover";
}

export function priceBounds(filter: PriceFilter) {
  if (filter === "under-100") {
    return { min: null, max: 99.99 };
  }
  if (filter === "100-299") {
    return { min: 100, max: 299 };
  }
  if (filter === "300-499") {
    return { min: 300, max: 499 };
  }
  if (filter === "500-plus") {
    return { min: 500, max: null };
  }
  return { min: null, max: null };
}

function inPriceBand(price: number, filter: PriceFilter) {
  const bounds = priceBounds(filter);
  if (bounds.min !== null && price < bounds.min) {
    return false;
  }
  if (bounds.max !== null && price > bounds.max) {
    return false;
  }
  return true;
}

function matchesQuery(product: CatalogProduct, q: string) {
  const tokens = q.toLowerCase().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) {
    return true;
  }

  const haystack = [
    product.name,
    product.rawTitleZh,
    product.seller,
    categoryLabel(product.category),
    product.category,
    ...product.colors,
    ...product.sizes,
  ]
    .join(" ")
    .toLowerCase();

  return tokens.every((token) => haystack.includes(token));
}

export function filterCatalog(products: CatalogProduct[], query: CatalogQuery) {
  const matched = products.filter((product) => {
    const categoryOk =
      query.category === "all" || product.category === query.category;
    return (
      categoryOk &&
      inPriceBand(product.priceCny, query.price) &&
      matchesQuery(product, query.q)
    );
  });

  const sorted = [...matched];

  if (query.sort === "price-asc") {
    sorted.sort((a, b) => a.priceCny - b.priceCny);
  } else if (query.sort === "price-desc") {
    sorted.sort((a, b) => b.priceCny - a.priceCny);
  } else if (query.sort === "qc") {
    sorted.sort((a, b) => b.qcPhotoCount - a.qcPhotoCount);
  } else if (query.sort === "name") {
    sorted.sort((a, b) => a.name.localeCompare(b.name));
  } else {
    sorted.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }

  return sorted;
}
