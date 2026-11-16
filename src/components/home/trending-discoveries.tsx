import Link from "next/link";

import { ProductCard } from "@/components/home/product-card";
import { PageContainer } from "@/components/layout/page-container";
import { demoProducts } from "@/lib/demo-products";

const trendingProducts = demoProducts.slice(0, 8);

export function TrendingDiscoveries() {
  return (
    <section aria-labelledby="trending-heading">
      <PageContainer className="py-16 sm:py-24">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-[0.22em] text-muted-foreground uppercase">
              Sample layout
            </p>
            <h2
              id="trending-heading"
              className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl"
            >
              Trending discoveries
            </h2>
            <p className="mt-4 text-sm leading-6 text-muted-foreground sm:text-base">
              These cards use demonstration data. Prices, QC counts, and images
              are samples, not real listings. Open a card to view its
              demonstration page.
            </p>
          </div>
          <Link
            href="/discover"
            className="text-sm font-medium underline-offset-4 hover:underline"
          >
            View the demonstration catalog
          </Link>
        </div>
        <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
          {trendingProducts.map((product, index) => (
            <ProductCard
              key={product.id}
              product={product}
              index={index}
              href={`/product/${product.id}`}
            />
          ))}
        </div>
      </PageContainer>
    </section>
  );
}
