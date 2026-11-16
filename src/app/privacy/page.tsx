import type { Metadata } from "next";

import { ComingSoon } from "@/components/layout/coming-soon";

export const metadata: Metadata = {
  title: "Privacy",
  description: "Privacy policy placeholder. This is not a legal document.",
};

export default function PrivacyPage() {
  return (
    <ComingSoon
      eyebrow="Legal placeholder"
      title="Privacy"
      description="This page is reserved for a future privacy policy. It is not a legal document, and no privacy terms are in effect here yet."
    />
  );
}
