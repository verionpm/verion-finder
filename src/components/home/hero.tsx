import { ProductSearchBar } from "@/components/search/product-search-bar";
import { PageContainer } from "@/components/layout/page-container";

export function Hero() {
  return (
    <section className="border-b border-border">
      <PageContainer className="py-20 sm:py-28">
        <p className="animate-fade-up text-xs font-medium tracking-[0.22em] text-muted-foreground uppercase">
          Discover
        </p>
        <h1 className="animate-fade-up mt-5 max-w-4xl text-5xl font-semibold tracking-tight text-balance sm:text-7xl">
          Find Anything. Shop Smarter.
        </h1>
        <p className="animate-fade-up mt-6 max-w-xl text-base leading-7 text-muted-foreground sm:text-lg">
          Discover products, explore real warehouse QC photos, and find the
          best shopping options — all in one place.
        </p>
        <div className="animate-fade-up mt-10">
          <ProductSearchBar />
        </div>
      </PageContainer>
    </section>
  );
}
