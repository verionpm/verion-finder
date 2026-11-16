"use client";

import { useState } from "react";

import { ImageGallery } from "@/components/media/image-gallery";
import { qcFrames, type DemoQcBatch } from "@/lib/demo-products";
import { formatDemoDate } from "@/lib/format";
import { cn } from "@/lib/utils";

export function QcGallery({ batches }: { batches: DemoQcBatch[] }) {
  const [batchId, setBatchId] = useState(batches[0]?.id ?? "");
  const batch = batches.find((item) => item.id === batchId) ?? batches[0];

  if (!batch) {
    return (
      <p className="text-sm text-muted-foreground">
        No demonstration QC batch is stored for this product.
      </p>
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,28rem)_1fr] lg:items-start">
      <ImageGallery
        key={batch.id}
        frames={qcFrames(batch)}
        labelledBy="qc-heading"
      />
      <div>
        <p className="text-sm leading-6 text-muted-foreground">
          Demonstration inspection data. These frames, weights, and dates are
          samples. They are not warehouse photos or real measurements.
        </p>
        {batches.length > 1 ? (
          <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="QC size variants">
            {batches.map((item) => {
              const active = item.id === batch.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setBatchId(item.id)}
                  className={cn(
                    "h-10 rounded-full border px-4 text-sm transition-colors duration-200",
                    active
                      ? "border-foreground bg-foreground text-background"
                      : "border-border hover:border-foreground",
                  )}
                >
                  Size {item.size}
                </button>
              );
            })}
          </div>
        ) : null}
        <dl className="mt-6 divide-y divide-border border-y border-border">
          <div className="flex items-baseline justify-between gap-6 py-4">
            <dt className="text-xs tracking-[0.16em] text-muted-foreground uppercase">
              Size variant
            </dt>
            <dd className="text-sm">{batch.size}</dd>
          </div>
          <div className="flex items-baseline justify-between gap-6 py-4">
            <dt className="text-xs tracking-[0.16em] text-muted-foreground uppercase">
              Weight
            </dt>
            <dd className="text-sm">
              {batch.weightGrams === null
                ? "Not included in this demo batch"
                : `${batch.weightGrams} g demo weight`}
            </dd>
          </div>
          <div className="flex items-baseline justify-between gap-6 py-4">
            <dt className="text-xs tracking-[0.16em] text-muted-foreground uppercase">
              Inspection date
            </dt>
            <dd className="text-sm">
              {batch.inspectedOn
                ? `${formatDemoDate(batch.inspectedOn)} demo date`
                : "Not included in this demo batch"}
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
