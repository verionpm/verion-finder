import type { Metadata } from "next";

import { ComingSoon } from "@/components/layout/coming-soon";

export const metadata: Metadata = {
  title: "Affiliate disclosure",
  description:
    "Affiliate disclosure placeholder. This version does not earn commission.",
};

export default function AffiliateDisclosurePage() {
  return (
    <ComingSoon
      eyebrow="Legal placeholder"
      title="Affiliate disclosure"
      description="This page is reserved for a future affiliate disclosure. Shopping-agent links are not connected, and this version does not earn commission."
    />
  );
}
