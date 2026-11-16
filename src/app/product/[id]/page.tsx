import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { PageContainer } from "@/components/layout/page-container";
import { ImageGallery } from "@/components/media/image-gallery";
import { AgentPanel } from "@/components/product/agent-panel";
import { OptionPicker } from "@/components/product/option-picker";
import { QcGallery } from "@/components/qc/qc-gallery";
import { formatCny } from "@/lib/format";
import { categoryLabel, type GalleryFrame } from "@/lib/product-record";
import { isProductId, queryPublishedProduct } from "@/lib/products";

type ProductPageProps = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { id } = await params;
  if (!isProductId(id)) {
    return { title: "Product" };
  }

  const result = await queryPublishedProduct(id);
  if (!result.ok || !result.product) {
    return { title: "Product" };
  }

  return {
    title: result.product.name,
    description: result.product.rawTitleZh,
  };
}

export default function ProductPage({ params }: ProductPageProps) {
  return (
    <Suspense
      fallback={
        <PageContainer className="py-14">
          <p className="text-sm text-muted-foreground">Loading product.</p>
        </PageContainer>
      }
    >
      <ProductDetails params={params} />
    </Suspense>
  );
}

async function ProductDetails({ params }: ProductPageProps) {
  const { id } = await params;
  if (!isProductId(id)) {
    notFound();
  }

  const result = await queryPublishedProduct(id);
  if (!result.ok) {
    return (
      <PageContainer className="py-20 sm:py-28">
        <p className="text-xs font-medium tracking-[0.22em] text-muted-foreground uppercase">
          Catalog
        </p>
        <h1 className="mt-4 text-4xl font-semibold tracking-tight">
          This product could not be loaded
        </h1>
        <p className="mt-4 max-w-xl text-sm leading-6 text-muted-foreground">
          {result.message}
        </p>
        <Link
          href="/discover"
          className="mt-8 inline-flex h-11 items-center rounded-full border border-border px-5 text-sm"
        >
          Back to Discover
        </Link>
      </PageContainer>
    );
  }
  if (!result.product) {
    notFound();
  }

  const product = result.product;
  const category = categoryLabel(product.category);
  const frames: GalleryFrame[] = [
    {
      id: `${product.id}-cover`,
      label: "Cover",
      variant: 0,
      imageUrl: product.coverImageUrl,
    },
  ];
  const specs = [
    { label: "Original title", value: product.rawTitleZh },
    { label: "Platform", value: product.platform },
    { label: "External item id", value: product.externalItemId },
  ];

  return (
    <PageContainer className="py-10 sm:py-14">
      <Link
        href="/discover"
        className="text-sm text-muted-foreground transition-colors duration-200 hover:text-foreground"
      >
        Back to Discover
      </Link>
      <div className="mt-6 grid gap-10 lg:grid-cols-2 lg:items-start">
        <ImageGallery frames={frames} labelledBy="product-views-heading" />
        <div>
          <p
            id="product-views-heading"
            className="text-xs font-medium tracking-[0.22em] text-muted-foreground uppercase"
          >
            {product.platform === "demo" ? "Demonstration product" : "Published product"}
          </p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">
            {product.name}
          </h1>
          <p className="mt-4 text-2xl tabular-nums">{formatCny(product.priceCny)}</p>
          <dl className="mt-6 space-y-3 text-sm">
            <div className="flex justify-between gap-6">
              <dt className="text-muted-foreground">Category</dt>
              <dd>{category}</dd>
            </div>
            <div className="flex justify-between gap-6">
              <dt className="text-muted-foreground">Seller</dt>
              <dd>{product.seller}</dd>
            </div>
            <div className="flex justify-between gap-6">
              <dt className="text-muted-foreground">QC photos</dt>
              <dd>{product.qcPhotoCount}</dd>
            </div>
          </dl>
          <p className="mt-4 text-sm leading-6 text-muted-foreground">
            {product.platform === "demo"
              ? "This row is labeled demonstration data. It is not a marketplace listing."
              : "Price, seller, and QC records come from the published database row."}
          </p>
          <div className="mt-8 space-y-6">
            <OptionPicker label="Available sizes" options={product.sizes} />
            <OptionPicker label="Available colors" options={product.colors} />
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            Size and color choices are visual only. Nothing is reserved.
          </p>
          <AgentPanel links={product.approvedLinks} />
        </div>
      </div>

      <section className="mt-16 border-t border-border pt-12" aria-labelledby="specs-heading">
        <h2 id="specs-heading" className="text-2xl font-semibold tracking-tight">
          Specifications
        </h2>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
          Values stored on the product row.
        </p>
        <dl className="mt-6 grid border-t border-border sm:grid-cols-2">
          {specs.map((spec) => (
            <div key={spec.label} className="border-b border-border py-4 sm:pr-8">
              <dt className="text-xs tracking-[0.16em] text-muted-foreground uppercase">
                {spec.label}
              </dt>
              <dd className="mt-2 text-sm">{spec.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="mt-16 border-t border-border pt-12" aria-labelledby="qc-heading">
        <h2 id="qc-heading" className="text-2xl font-semibold tracking-tight">
          Warehouse QC
        </h2>
        <div className="mt-8">
          <QcGallery batches={product.batches} />
        </div>
      </section>
    </PageContainer>
  );
}
