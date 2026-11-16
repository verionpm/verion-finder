import type { Metadata } from "next";
import Link from "next/link";

import { PageContainer } from "@/components/layout/page-container";
import { categories } from "@/lib/navigation";

export const metadata: Metadata = {
  title: "Categories",
  description: "Category placeholders. Product lists are not connected yet.",
};

export default function CategoriesPage() {
  return (
    <PageContainer className="py-20 sm:py-28">
      <div className="max-w-2xl">
        <p className="text-xs font-medium tracking-[0.22em] text-muted-foreground uppercase">
          Coming soon
        </p>
        <h1 className="mt-4 text-4xl font-semibold tracking-tight sm:text-5xl">
          Categories
        </h1>
        <p className="mt-5 text-base leading-7 text-muted-foreground sm:text-lg">
          Choose a category to open its placeholder. No products are listed
          yet.
        </p>
      </div>
      <ul className="mt-12 divide-y divide-border border-y border-border">
        {categories.map((category) => (
          <li key={category.slug}>
            <Link
              href={`/categories/${category.slug}`}
              className="flex flex-col gap-1 py-5 transition-colors duration-200 hover:text-muted-foreground sm:flex-row sm:items-center sm:justify-between"
            >
              <span className="text-lg font-medium tracking-tight">
                {category.label}
              </span>
              <span className="text-sm text-muted-foreground">
                {category.description}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </PageContainer>
  );
}
