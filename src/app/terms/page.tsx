import type { Metadata } from "next";

import { ComingSoon } from "@/components/layout/coming-soon";

export const metadata: Metadata = {
  title: "Terms",
  description: "Terms placeholder. This is not a legal document.",
};

export default function TermsPage() {
  return (
    <ComingSoon
      eyebrow="Legal placeholder"
      title="Terms"
      description="This page is reserved for future terms of use. It is not a legal document, and no terms are in effect here yet."
    />
  );
}
