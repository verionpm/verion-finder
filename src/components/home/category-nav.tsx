import Link from "next/link";

import { PageContainer } from "@/components/layout/page-container";
import { categories } from "@/lib/navigation";

export function CategoryNav() {
  return (
    <section aria-labelledby="categories-heading" className="border-t border-border">
      <PageContainer className="py-16 sm:py-24">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-xl">
            <p className="text-xs font-medium tracking-[0.22em] text-muted-foreground uppercase">
              Browse
            </p>
            <h2
              id="categories-heading"
              className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl"
            >
              Categories
            </h2>
          </div>
          <p className="max-w-sm text-sm leading-6 text-muted-foreground">
            Each category opens the demonstration catalog. The products there
            are samples.
          </p>
        </div>
        <ul className="mt-10 flex gap-3 overflow-x-auto pb-1">
          {categories.map((category) => (
            <li key={category.slug} className="shrink-0">
              <Link
                href={`/discover?category=${category.slug}`}
                className="inline-flex h-12 items-center rounded-full border border-border px-5 text-sm transition-colors duration-200 hover:border-foreground hover:bg-foreground hover:text-background"
              >
                {category.label}
              </Link>
            </li>
          ))}
        </ul>
      </PageContainer>
    </section>
  );
}
