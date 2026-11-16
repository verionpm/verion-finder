import Link from "next/link";

import { cn } from "@/lib/utils";

export function Logo({
  className,
  onNavigate,
}: {
  className?: string;
  onNavigate?: () => void;
}) {
  return (
    <Link
      href="/"
      onClick={onNavigate}
      className={cn("flex items-center gap-2.5", className)}
    >
      <span
        aria-hidden
        className="grid size-8 place-items-center rounded-md border border-foreground bg-foreground text-[11px] font-medium text-background"
      >
        V
      </span>
      <span className="text-sm font-semibold tracking-[0.22em]">VERION</span>
    </Link>
  );
}
