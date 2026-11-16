import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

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
      ? `${category.label} in the demonstration catalog.`
      : "Category placeholder.",
  };
}

export default async function CategoryPage({ params }: CategoryPageProps) {
  const { slug } = await params;
  const category = getCategory(slug);

  if (!category) {
    notFound();
  }

  redirect(`/discover?category=${category.slug}`);
}
