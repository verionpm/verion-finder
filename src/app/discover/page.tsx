import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { CatalogBrowser } from "@/components/catalog/catalog-browser";
import { CatalogSkeleton } from "@/components/catalog/catalog-skeleton";
import { PageContainer } from "@/components/layout/page-container";
import { parseCatalogQuery } from "@/lib/catalog";
import { isProductLinkAttempt } from "@/lib/marketplace/parse-link";
import { queryCatalog } from "@/lib/products";

export const metadata: Metadata = {
  title: "Discover",
  description: "Browse published products, then filter by keyword, category, and price.",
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
        Catalog
      </p>
      <h1 className="mt-3 max-w-3xl text-4xl font-semibold tracking-tight sm:text-5xl">
        Discover products
      </h1>
      <p className="mt-4 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">
        Published products from the database. Keyword search matches the title,
        seller, category, sizes, and colors. Image search is not connected.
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
  const params = await searchParams;
  const rawQuery = Array.isArray(params.q) ? params.q[0] : params.q;
  if (rawQuery && isProductLinkAttempt(rawQuery)) {
    redirect(`/import?url=${encodeURIComponent(rawQuery)}`);
  }

  const query = parseCatalogQuery(params);
  const result = await queryCatalog(query);

  if (!result.ok) {
    return (
      <CatalogBrowser
        query={query}
        products={[]}
        publishedCount={0}
        error={result.message}
      />
    );
  }

  return (
    <CatalogBrowser
      query={query}
      products={result.products}
      publishedCount={result.publishedCount}
      error={null}
    />
  );
}
