import Link from "next/link";

import { DemoFrame } from "@/components/media/demo-frame";
import { formatCny } from "@/lib/format";
import { getCategory } from "@/lib/navigation";
import { qcPhotoCount, type DemoProduct } from "@/lib/demo-products";

export function ProductCard({
  product,
  index,
  href,
}: {
  product: DemoProduct;
  index: number;
  href?: string;
}) {
  const category = getCategory(product.category)?.label ?? product.category;
  const body = (
    <>
      <div className="overflow-hidden rounded-2xl border border-border bg-neutral-100 transition-colors duration-300 group-hover:border-foreground/40">
        <div className="relative aspect-[3/4]">
          <DemoFrame
            label={category}
            variant={index}
            className="absolute inset-0 origin-center transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
          />
        </div>
      </div>
      <div className="mt-4 flex items-start justify-between gap-4">
        <div>
          <p className="text-[11px] tracking-[0.16em] text-muted-foreground uppercase">
            {category}
          </p>
          <h3 className="mt-1 text-sm font-medium tracking-tight">
            {product.name}
          </h3>
        </div>
        <p className="text-sm tabular-nums">{formatCny(product.priceCny)}</p>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">
        {qcPhotoCount(product)} demo QC photos
      </p>
    </>
  );

  if (!href) {
    return <article className="group cursor-default">{body}</article>;
  }

  return (
    <article>
      <Link
        href={href}
        className="group block rounded-2xl focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        {body}
      </Link>
    </article>
  );
}
