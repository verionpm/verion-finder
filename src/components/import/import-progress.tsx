"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import { jobStatusView } from "@/lib/import/status-copy";
import type { ImportErrorCode } from "@/lib/import/worker-step";
import type { ImportJobState } from "@/lib/import/public-import";

type JobView = {
  status: string;
  errorCode: string | null;
  productId: string | null;
};

const maxPolls = 40;

export function ImportProgress({ jobId, initial }: { jobId: string; initial: JobView }) {
  const [job, setJob] = useState(initial);
  const [polls, setPolls] = useState(0);
  const [stopped, setStopped] = useState(false);
  const view = jobStatusView(asState(job.status), asCode(job.errorCode));

  useEffect(() => {
    if (view.terminal || stopped || polls >= maxPolls) {
      return;
    }

    const timer = window.setTimeout(async () => {
      const response = await fetch(`/api/import/${jobId}`, { cache: "no-store" });
      const body = (await response.json().catch(() => null)) as JobView | null;
      if (body && typeof body.status === "string") {
        setJob({
          status: body.status,
          errorCode: typeof body.errorCode === "string" ? body.errorCode : null,
          productId: typeof body.productId === "string" ? body.productId : null,
        });
      }
      setPolls((count) => count + 1);
      if (polls + 1 >= maxPolls) {
        setStopped(true);
      }
    }, 3000);

    return () => window.clearTimeout(timer);
  }, [job, jobId, polls, stopped, view.terminal]);

  return (
    <div role="status">
      <h1 className="mt-3 text-4xl font-semibold tracking-tight">{view.title}</h1>
      <p className="mt-4 max-w-2xl text-sm leading-6 text-muted-foreground">{view.body}</p>
      {job.status === "completed" && job.productId ? (
        <Link
          href={`/product/${job.productId}`}
          className="mt-6 inline-flex h-11 items-center rounded-full border border-border px-5 text-sm"
        >
          Open product
        </Link>
      ) : null}
      {!view.terminal && stopped ? (
        <p className="mt-6 text-sm text-muted-foreground">
          The import is still running. Refresh this page to check again.
        </p>
      ) : null}
    </div>
  );
}

function asState(status: string): ImportJobState {
  if (
    status === "queued" ||
    status === "processing" ||
    status === "completed" ||
    status === "failed" ||
    status === "unsupported" ||
    status === "needs_review"
  ) {
    return status;
  }
  return "failed";
}

function asCode(code: string | null): ImportErrorCode | null {
  if (
    code === "provider_not_configured" ||
    code === "provider_timeout" ||
    code === "provider_unavailable" ||
    code === "provider_rate_limited" ||
    code === "provider_auth" ||
    code === "product_not_found" ||
    code === "invalid_metadata" ||
    code === "mock_rejected" ||
    code === "existing_record" ||
    code === "persistence_failed"
  ) {
    return code;
  }
  return null;
}
