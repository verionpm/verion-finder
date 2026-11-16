import type { Metadata } from "next";
import { Suspense } from "react";

import { CategoryNav } from "@/components/home/category-nav";
import { Hero } from "@/components/home/hero";
import { QcFinderPreview } from "@/components/home/qc-finder-preview";
import { TrendingDiscoveries } from "@/components/home/trending-discoveries";
import { PageContainer } from "@/components/layout/page-container";

export const metadata: Metadata = {
  title: {
    absolute: "Discover · Verion Finder",
  },
  description:
    "Discover products, explore real warehouse QC photos, and find the best shopping options — all in one place.",
};

export default function Home() {
  return (
    <>
      <Hero />
      <Suspense
        fallback={
          <PageContainer className="py-16">
            <p className="text-sm text-muted-foreground">
              Loading published products.
            </p>
          </PageContainer>
        }
      >
        <TrendingDiscoveries />
      </Suspense>
      <CategoryNav />
      <QcFinderPreview />
    </>
  );
}
