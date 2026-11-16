import type { Metadata } from "next";

import { ComingSoon } from "@/components/layout/coming-soon";

export const metadata: Metadata = {
  title: "QC Finder",
  description:
    "A full QC Finder is not connected. Stored QC frames are on product pages.",
};

export default function QcFinderPage() {
  return (
    <ComingSoon
      title="QC Finder"
      description="A full QC Finder is not connected yet. Open a product from Discover to view the QC frames stored for that product."
    />
  );
}
