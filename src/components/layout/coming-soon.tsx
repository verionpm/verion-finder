import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { PageContainer } from "@/components/layout/page-container";
import { cn } from "@/lib/utils";

export function ComingSoon({
  eyebrow = "Coming soon",
  title,
  description,
}: {
  eyebrow?: string;
  title: string;
  description: string;
}) {
  return (
    <PageContainer className="py-20 sm:py-28">
      <div className="max-w-2xl">
        <p className="text-xs font-medium tracking-[0.22em] text-muted-foreground uppercase">
          {eyebrow}
        </p>
        <h1 className="mt-4 text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
          {title}
        </h1>
        <p className="mt-5 text-base leading-7 text-muted-foreground sm:text-lg">
          {description}
        </p>
        <Link
          href="/discover"
          className={cn(buttonVariants({ variant: "outline" }), "mt-8 h-11 rounded-full px-5")}
        >
          Back to Discover
        </Link>
      </div>
    </PageContainer>
  );
}
