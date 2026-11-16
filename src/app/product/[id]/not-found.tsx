import Link from "next/link";

import { PageContainer } from "@/components/layout/page-container";

export default function ProductNotFound() {
  return (
    <PageContainer className="py-20 sm:py-28">
      <p className="text-xs font-medium tracking-[0.22em] text-muted-foreground uppercase">
        Catalog
      </p>
      <h1 className="mt-4 text-4xl font-semibold tracking-tight">
        This product is not published
      </h1>
      <p className="mt-4 max-w-xl text-sm leading-6 text-muted-foreground">
        No published product matches this address.
      </p>
      <Link
        href="/discover"
        className="mt-8 inline-flex h-11 items-center rounded-full border border-border px-5 text-sm"
      >
        Back to Discover
      </Link>
    </PageContainer>
  );
}
