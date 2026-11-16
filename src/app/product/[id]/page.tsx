import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { PageContainer } from "@/components/layout/page-container";
import { ImageGallery } from "@/components/media/image-gallery";
import { AgentPanel } from "@/components/product/agent-panel";
import { OptionPicker } from "@/components/product/option-picker";
import { QcGallery } from "@/components/qc/qc-gallery";
import {
  demoProducts,
  getProduct,
  productViews,
  qcPhotoCount,
} from "@/lib/demo-products";
import { formatCny } from "@/lib/format";
import { getCategory } from "@/lib/navigation";

type ProductPageProps = {
  params: Promise<{ id: string }>;
};

export function generateStaticParams() {
  return demoProducts.map((product) => ({ id: product.id }));
}

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { id } = await params;
  const product = getProduct(id);

  if (!product) {
    return { title: "Product" };
  }

  return {
    title: product.name,
    description: `Demonstration page for ${product.name}. Not a real listing.`,
  };
}

export default function ProductPage({ params }: ProductPageProps) {
  return (
    <Suspense
      fallback={
        <PageContainer className="py-14">
          <p className="text-sm text-muted-foreground">
            Loading demonstration product.
          </p>
        </PageContainer>
      }
    >
      <ProductDetails params={params} />
    </Suspense>
  );
}

async function ProductDetails({ params }: ProductPageProps) {
  const { id } = await params;
  const product = getProduct(id);

  if (!product) {
    notFound();
  }

  const category = getCategory(product.category)?.label ?? product.category;

  return (
    <PageContainer className="py-10 sm:py-14">
      <Link
        href="/discover"
        className="text-sm text-muted-foreground transition-colors duration-200 hover:text-foreground"
      >
        Back to Discover
      </Link>
      <div className="mt-6 grid gap-10 lg:grid-cols-2 lg:items-start">
        <ImageGallery
          frames={productViews(product)}
          labelledBy="product-views-heading"
        />
        <div>
          <p
            id="product-views-heading"
            className="text-xs font-medium tracking-[0.22em] text-muted-foreground uppercase"
          >
            Demonstration product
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
              <dd>{qcPhotoCount(product)} demo photos</dd>
            </div>
          </dl>
          <p className="mt-4 text-sm leading-6 text-muted-foreground">
            {product.seller} is a demonstration seller. The price is a sample
            in Chinese yuan, not a live offer.
          </p>
          <div className="mt-8 space-y-6">
            <OptionPicker label="Available sizes" options={product.sizes} />
            <OptionPicker label="Available colors" options={product.colors} />
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            Size and color choices are visual only. Nothing is reserved.
          </p>
          <AgentPanel />
        </div>
      </div>

      <section className="mt-16 border-t border-border pt-12" aria-labelledby="specs-heading">
        <h2 id="specs-heading" className="text-2xl font-semibold tracking-tight">
          Specifications
        </h2>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
          Demonstration specifications. These values were not measured from a
          real item.
        </p>
        <dl className="mt-6 grid border-t border-border sm:grid-cols-2">
          {product.specs.map((spec) => (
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
          <QcGallery batches={product.qcBatches} />
        </div>
      </section>
    </PageContainer>
  );
}
