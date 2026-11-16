import type { Metadata } from "next";

import { ComingSoon } from "@/components/layout/coming-soon";

export const metadata: Metadata = {
  title: "QC Finder",
  description:
    "QC Finder will show real warehouse inspection photos. None are loaded yet.",
};

export default function QcFinderPage() {
  return (
    <ComingSoon
      title="QC Finder"
      description="This is where you will explore real warehouse inspection photos. The page is a placeholder. No photos, products, or inspections are available yet."
    />
  );
}
