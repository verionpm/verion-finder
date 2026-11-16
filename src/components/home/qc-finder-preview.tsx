import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import { PageContainer } from "@/components/layout/page-container";

const frames = ["01", "02", "03"];

export function QcFinderPreview() {
  return (
    <section aria-labelledby="qc-heading" className="border-t border-border bg-neutral-50">
      <PageContainer className="grid items-center gap-12 py-16 sm:py-24 lg:grid-cols-2">
        <div className="max-w-xl">
          <p className="text-xs font-medium tracking-[0.22em] text-muted-foreground uppercase">
            QC Finder
          </p>
          <h2
            id="qc-heading"
            className="mt-3 text-3xl font-semibold tracking-tight text-balance sm:text-4xl"
          >
            See the warehouse before you buy.
          </h2>
          <p className="mt-5 text-base leading-7 text-muted-foreground">
            QC Finder is where you will open real inspection photos taken in
            the warehouse: stitching, material, measurements, and visible
            flaws. You will be able to review those photos next to the product
            before choosing a shopping agent.
          </p>
          <p className="mt-4 text-sm leading-6 text-muted-foreground">
            No warehouse photos are loaded in this version.
          </p>
          <Link
            href="/qc-finder"
            className="mt-8 inline-flex items-center gap-2 text-sm font-medium transition-opacity duration-200 hover:opacity-60"
          >
            Open QC Finder
            <ArrowUpRight className="size-4" aria-hidden />
          </Link>
        </div>
        <div>
          <div className="grid grid-cols-3 gap-3">
            {frames.map((frame) => (
              <div
                key={frame}
                className="flex aspect-[3/4] items-end rounded-2xl border border-dashed border-neutral-300 bg-white p-3"
              >
                <span className="text-[10px] tracking-[0.18em] text-neutral-400 uppercase">
                  Frame {frame}
                </span>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            Empty frames. Not real QC photos.
          </p>
        </div>
      </PageContainer>
    </section>
  );
}
