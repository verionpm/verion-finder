"use client";

import { useState } from "react";

import { cn } from "@/lib/utils";

export function OptionPicker({
  label,
  options,
}: {
  label: string;
  options: string[];
}) {
  const [selected, setSelected] = useState(options[0] ?? "");

  return (
    <fieldset>
      <legend className="text-xs tracking-[0.16em] text-muted-foreground uppercase">
        {label}
      </legend>
      <div className="mt-3 flex flex-wrap gap-2">
        {options.map((option) => {
          const active = option === selected;
          return (
            <button
              key={option}
              type="button"
              aria-pressed={active}
              onClick={() => setSelected(option)}
              className={cn(
                "h-10 rounded-full border px-4 text-sm transition-colors duration-200",
                active
                  ? "border-foreground bg-foreground text-background"
                  : "border-border hover:border-foreground",
              )}
            >
              {option}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
