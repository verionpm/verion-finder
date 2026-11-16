import { ProductCard } from "@/components/home/product-card";
import { PageContainer } from "@/components/layout/page-container";
import { demoProducts } from "@/lib/demo-products";

export function TrendingDiscoveries() {
  return (
    <section aria-labelledby="trending-heading">
      <PageContainer className="py-16 sm:py-24">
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
            These cards are demo data for the design. Names, CNY prices, and
            QC counts are samples. They are not products you can open or buy.
          </p>
        </div>
        <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
          {demoProducts.map((product, index) => (
            <ProductCard key={product.id} product={product} index={index} />
          ))}
        </div>
      </PageContainer>
    </section>
  );
}
