import type { Metadata } from "next";

import { ComingSoon } from "@/components/layout/coming-soon";

export const metadata: Metadata = {
  title: "QC Finder",
  description:
    "A full QC Finder is not connected. Sample inspection frames are on demonstration product pages.",
};

export default function QcFinderPage() {
  return (
    <ComingSoon
      title="QC Finder"
      description="A full QC Finder is not connected yet. Open a demonstration product from Discover to view sample front, back, and detail frames. Those frames are not real warehouse photos."
    />
  );
}
