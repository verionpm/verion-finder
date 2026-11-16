import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { ImportForm } from "@/components/import/import-form";
import { PageContainer } from "@/components/layout/page-container";
import { requestPublicImport } from "@/lib/import/request-public";
import { publicImportMessage } from "@/lib/import/status-copy";

export const metadata: Metadata = {
  title: "Import",
  description: "Paste a Weidian, Taobao, or 1688 product URL to import its listing.",
};

export default function ImportPage({
  searchParams,
}: {
  searchParams: Promise<{ url?: string | string[] }>;
}) {
  return (
    <Suspense
      fallback={
        <PageContainer className="py-14">
          <p className="text-sm text-muted-foreground">Checking the product link.</p>
        </PageContainer>
      }
    >
      <ImportScreen searchParams={searchParams} />
    </Suspense>
  );
}

async function ImportScreen({
  searchParams,
}: {
  searchParams: Promise<{ url?: string | string[] }>;
}) {
  const params = await searchParams;
  const url = Array.isArray(params.url) ? params.url[0] ?? "" : params.url ?? "";
  const result = url ? await requestPublicImport(url) : null;
  if (result?.ok && result.outcome === "existing_product") {
    redirect(`/product/${result.productId}`);
  }
  if (result?.ok) {
    redirect(`/import/${result.jobId}`);
  }

  return (
    <PageContainer className="py-14">
      <p className="text-xs font-medium tracking-[0.22em] text-muted-foreground uppercase">
        Import
      </p>
      <h1 className="mt-3 text-4xl font-semibold tracking-tight">Import a product link</h1>
      <p className="mt-4 max-w-2xl text-sm leading-6 text-muted-foreground">
        Paste a direct Weidian, Taobao, or 1688 product URL. A published product opens
        immediately. A new listing is queued for an authorized provider. Keyword search
        stays on Discover.
      </p>
      <ImportForm
        defaultUrl={url}
        initialMessage={result && !result.ok ? publicImportMessage(result) : null}
      />
    </PageContainer>
  );
}
