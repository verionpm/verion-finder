import type { Metadata } from "next";

import { CategoryNav } from "@/components/home/category-nav";
import { Hero } from "@/components/home/hero";
import { QcFinderPreview } from "@/components/home/qc-finder-preview";
import { TrendingDiscoveries } from "@/components/home/trending-discoveries";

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
      <TrendingDiscoveries />
      <CategoryNav />
      <QcFinderPreview />
    </>
  );
}
