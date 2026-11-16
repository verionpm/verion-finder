import Link from "next/link";

import { ProductCard } from "@/components/home/product-card";
import { PageContainer } from "@/components/layout/page-container";
import { queryCatalog } from "@/lib/products";

export async function TrendingDiscoveries() {
  const result = await queryCatalog({
    q: "",
    category: "all",
    price: "any",
    sort: "featured",
  });
  const products = result.ok ? result.products.slice(0, 8) : [];

  return (
    <section aria-labelledby="trending-heading">
      <PageContainer className="py-16 sm:py-24">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-[0.22em] text-muted-foreground uppercase">
              Published catalog
            </p>
            <h2
              id="trending-heading"
              className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl"
            >
              Trending discoveries
            </h2>
            <p className="mt-4 text-sm leading-6 text-muted-foreground sm:text-base">
              The first published products, oldest first. Open a card for its
              stored price, variants, and QC records.
            </p>
          </div>
          <Link
            href="/discover"
            className="text-sm font-medium underline-offset-4 hover:underline"
          >
            View the catalog
          </Link>
        </div>
        {result.ok ? null : (
          <div className="mt-10 rounded-2xl border border-dashed border-border px-6 py-16 text-center">
            <h3 className="text-2xl font-semibold tracking-tight">
              Catalog unavailable
            </h3>
            <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-muted-foreground">
              {result.message}
            </p>
          </div>
        )}
        {result.ok && products.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-dashed border-border px-6 py-16 text-center">
            <h3 className="text-2xl font-semibold tracking-tight">
              No published products
            </h3>
            <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-muted-foreground">
              The database has no published products yet.
            </p>
          </div>
        ) : null}
        {products.length > 0 ? (
          <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
            {products.map((product, index) => (
              <ProductCard
                key={product.id}
                product={product}
                index={index}
                href={`/product/${product.id}`}
              />
            ))}
          </div>
        ) : null}
      </PageContainer>
    </section>
  );
}
