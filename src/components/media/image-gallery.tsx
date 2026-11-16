"use client";

import { useState } from "react";

import { DemoFrame } from "@/components/media/demo-frame";
import type { DemoFrame as DemoFrameData } from "@/lib/demo-products";
import { cn } from "@/lib/utils";

export function ImageGallery({
  frames,
  labelledBy,
}: {
  frames: DemoFrameData[];
  labelledBy: string;
}) {
  const [selectedId, setSelectedId] = useState(frames[0]?.id ?? "");
  const selected = frames.find((frame) => frame.id === selectedId) ?? frames[0];

  if (!selected) {
    return null;
  }

  return (
    <div>
      <div className="relative aspect-[3/4] overflow-hidden rounded-2xl border border-border bg-neutral-100">
        <DemoFrame
          label={selected.label}
          variant={selected.variant}
          className="absolute inset-0"
        />
      </div>
      <p className="mt-3 text-xs text-muted-foreground">
        Demonstration image. Not a photograph of a real product.
      </p>
      <div
        className="mt-4 flex gap-2 overflow-x-auto"
        role="group"
        aria-labelledby={labelledBy}
      >
        {frames.map((frame) => {
          const active = frame.id === selected.id;
          return (
            <button
              key={frame.id}
              type="button"
              aria-pressed={active}
              onClick={() => setSelectedId(frame.id)}
              className={cn(
                "relative h-20 w-16 shrink-0 overflow-hidden rounded-xl border bg-neutral-100 transition-colors duration-200",
                active ? "border-foreground" : "border-border",
              )}
            >
              <DemoFrame
                label={frame.label}
                variant={frame.variant}
                showLabel={false}
                className="absolute inset-0"
              />
              <span className="sr-only">{frame.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
