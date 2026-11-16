import type { Metadata } from "next";
import { Suspense } from "react";

import { CatalogBrowser } from "@/components/catalog/catalog-browser";
import { CatalogSkeleton } from "@/components/catalog/catalog-skeleton";
import { PageContainer } from "@/components/layout/page-container";
import { parseCatalogQuery } from "@/lib/catalog";
import { demoProducts } from "@/lib/demo-products";

export const metadata: Metadata = {
  title: "Discover",
  description:
    "Browse the demonstration product catalog. These are sample listings, not real products.",
};

type DiscoverPageProps = {
  searchParams: Promise<{
    q?: string | string[];
    category?: string | string[];
    price?: string | string[];
    sort?: string | string[];
  }>;
};

export default function DiscoverPage({ searchParams }: DiscoverPageProps) {
  return (
    <PageContainer className="py-12 sm:py-16">
      <p className="text-xs font-medium tracking-[0.22em] text-muted-foreground uppercase">
        Demonstration catalog
      </p>
      <h1 className="mt-3 max-w-3xl text-4xl font-semibold tracking-tight sm:text-5xl">
        Discover products
      </h1>
      <p className="mt-4 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">
        {demoProducts.length} sample products with sample prices and QC counts.
        Keyword search filters this local list. Nothing here is a real listing.
      </p>
      <Suspense fallback={<CatalogSkeleton />}>
        <CatalogResults searchParams={searchParams} />
      </Suspense>
    </PageContainer>
  );
}

async function CatalogResults({
  searchParams,
}: Pick<DiscoverPageProps, "searchParams">) {
  const query = parseCatalogQuery(await searchParams);
  return <CatalogBrowser query={query} />;
}
