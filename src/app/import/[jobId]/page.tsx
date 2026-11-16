import type { Metadata } from "next";
import { Suspense } from "react";

import { ImportProgress } from "@/components/import/import-progress";
import { PageContainer } from "@/components/layout/page-container";
import { readPublicImportJob } from "@/lib/import/request-public";

export const metadata: Metadata = {
  title: "Import status",
  description: "Progress for a product import.",
};

export default function ImportJobPage({
  params,
}: {
  params: Promise<{ jobId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <PageContainer className="py-14">
          <p className="text-sm text-muted-foreground">Checking the import.</p>
        </PageContainer>
      }
    >
      <ImportJob params={params} />
    </Suspense>
  );
}

async function ImportJob({ params }: { params: Promise<{ jobId: string }> }) {
  const { jobId } = await params;
  const result = await readPublicImportJob(jobId);

  return (
    <PageContainer className="py-14">
      <p className="text-xs font-medium tracking-[0.22em] text-muted-foreground uppercase">
        Import
      </p>
      {result.ok ? (
        <ImportProgress jobId={jobId} initial={result} />
      ) : (
        <h1 className="mt-3 text-4xl font-semibold tracking-tight">Import status</h1>
      )}
      {!result.ok ? (
        <p className="mt-4 max-w-2xl text-sm leading-6 text-muted-foreground">
          {result.code === "not_found"
            ? "This import could not be found."
            : result.code === "limit_reached"
              ? "Too many status checks were made. Wait a minute and refresh."
              : "message" in result
                ? result.message
                : "The import status could not be read."}
        </p>
      ) : null}
    </PageContainer>
  );
}
