import Link from "next/link";
import { Search } from "lucide-react";

import { ProductCard } from "@/components/home/product-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  catalogHref,
  priceFilters,
  sortOptions,
  type CatalogQuery,
} from "@/lib/catalog";
import type { CatalogProduct } from "@/lib/product-record";
import { categories } from "@/lib/navigation";
import { cn } from "@/lib/utils";

function FilterLink({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "true" : undefined}
      className={cn(
        "inline-flex h-10 shrink-0 items-center rounded-full border px-4 text-sm transition-colors duration-200",
        active
          ? "border-foreground bg-foreground text-background"
          : "border-border hover:border-foreground",
      )}
    >
      {children}
    </Link>
  );
}

export function CatalogBrowser({
  query,
  products,
  publishedCount,
  error,
}: {
  query: CatalogQuery;
  products: CatalogProduct[];
  publishedCount: number;
  error: string | null;
}) {
  const filtersActive =
    query.q.length > 0 ||
    query.category !== "all" ||
    query.price !== "any" ||
    query.sort !== "featured";

  return (
    <div className="mt-10">
      <form action="/discover" className="flex flex-col gap-3 sm:flex-row">
        {query.category !== "all" ? (
          <input type="hidden" name="category" value={query.category} />
        ) : null}
        {query.price !== "any" ? (
          <input type="hidden" name="price" value={query.price} />
        ) : null}
        {query.sort !== "featured" ? (
          <input type="hidden" name="sort" value={query.sort} />
        ) : null}
        <label htmlFor="catalog-search" className="sr-only">
          Search published products
        </label>
        <div className="flex h-14 min-w-0 flex-1 items-center gap-2 rounded-full border border-border bg-background pr-1.5 pl-4 transition-colors duration-200 focus-within:border-foreground">
          <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          <Input
            id="catalog-search"
            name="q"
            defaultValue={query.q}
            placeholder="Search published products"
            maxLength={80}
            className="h-11 border-0 bg-transparent px-1 shadow-none focus-visible:ring-0 md:text-base"
          />
          <Button type="submit" className="h-11 rounded-full px-5">
            Search
          </Button>
        </div>
      </form>

      <div className="mt-6 space-y-4">
        <div>
          <p className="text-xs tracking-[0.16em] text-muted-foreground uppercase">
            Category
          </p>
          <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
            <FilterLink
              href={catalogHref(query, { category: "all" })}
              active={query.category === "all"}
            >
              All
            </FilterLink>
            {categories.map((category) => (
              <FilterLink
                key={category.slug}
                href={catalogHref(query, { category: category.slug })}
                active={query.category === category.slug}
              >
                {category.label}
              </FilterLink>
            ))}
          </div>
        </div>
        <div>
          <p className="text-xs tracking-[0.16em] text-muted-foreground uppercase">
            Price
          </p>
          <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
            {priceFilters.map((filter) => (
              <FilterLink
                key={filter.id}
                href={catalogHref(query, { price: filter.id })}
                active={query.price === filter.id}
              >
                {filter.label}
              </FilterLink>
            ))}
          </div>
        </div>
        <div>
          <p className="text-xs tracking-[0.16em] text-muted-foreground uppercase">
            Sort
          </p>
          <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
            {sortOptions.map((option) => (
              <FilterLink
                key={option.id}
                href={catalogHref(query, { sort: option.id })}
                active={query.sort === option.id}
              >
                {option.label}
              </FilterLink>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground" role="status">
          {error
            ? "The catalog could not be loaded."
            : `Showing ${products.length} of ${publishedCount} published products${
                query.q ? ` for “${query.q}”` : ""
              }.`}
        </p>
        {filtersActive ? (
          <Link
            href="/discover"
            className="text-sm underline-offset-4 hover:underline"
          >
            Clear filters
          </Link>
        ) : null}
      </div>

      {error ? (
        <div className="mt-8 rounded-2xl border border-dashed border-border px-6 py-16 text-center">
          <h2 className="text-2xl font-semibold tracking-tight">
            Catalog unavailable
          </h2>
          <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-muted-foreground">
            {error}
          </p>
        </div>
      ) : products.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-border px-6 py-16 text-center">
          <h2 className="text-2xl font-semibold tracking-tight">
            No published products match
          </h2>
          <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-muted-foreground">
            {query.q
              ? `Nothing published matches “${query.q}”.`
              : publishedCount === 0
                ? "The database has no published products yet."
                : "Nothing published matches these filters."}{" "}
            {publishedCount > 0 ? "Try another keyword, or clear the filters." : ""}
          </p>
          <Link
            href="/discover"
            className="mt-6 inline-flex h-11 items-center rounded-full border border-border px-5 text-sm transition-colors duration-200 hover:border-foreground"
          >
            Clear filters
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
          {products.map((product, index) => (
            <ProductCard
              key={product.id}
              product={product}
              index={index}
              href={`/product/${product.id}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
