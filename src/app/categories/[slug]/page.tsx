import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ComingSoon } from "@/components/layout/coming-soon";
import { categories, getCategory } from "@/lib/navigation";

type CategoryPageProps = {
  params: Promise<{ slug: string }>;
};

export function generateStaticParams() {
  return categories.map((category) => ({ slug: category.slug }));
}

export async function generateMetadata({
  params,
}: CategoryPageProps): Promise<Metadata> {
  const { slug } = await params;
  const category = getCategory(slug);

  return {
    title: category?.label ?? "Category",
    description: category
      ? `${category.label} is a placeholder category. No products are listed yet.`
      : "Category placeholder.",
  };
}

export default async function CategoryPage({ params }: CategoryPageProps) {
  const { slug } = await params;
  const category = getCategory(slug);

  if (!category) {
    notFound();
  }

  return (
    <ComingSoon
      eyebrow={category.label}
      title={`${category.label} is coming soon`}
      description={`${category.description} This category is a placeholder. No products are listed yet.`}
    />
  );
}
