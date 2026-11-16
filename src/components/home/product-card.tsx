import { formatCny } from "@/lib/format";
import type { DemoProduct } from "@/lib/demo-products";

const frames = [
  "M48 36h72v300H48z",
  "M36 48h150v16H36zm0 250h210v16H36z",
  "M70 40c48 0 86 54 86 140s-38 140-86 140S20 266 20 180 58 40 70 40z",
  "M40 280 180 40h28L68 280z",
];

export function ProductCard({
  product,
  index,
}: {
  product: DemoProduct;
  index: number;
}) {
  const frame = frames[index % frames.length];

  return (
    <article className="group cursor-default">
      <div className="overflow-hidden rounded-2xl border border-border bg-neutral-100 transition-colors duration-300 group-hover:border-foreground/40">
        <div className="relative aspect-[3/4]">
          <svg
            aria-hidden
            viewBox="0 0 240 320"
            className="absolute inset-0 size-full origin-center transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
          >
            <rect width="240" height="320" className="fill-neutral-100" />
            <path d={frame} className="fill-neutral-300" />
          </svg>
          <span className="absolute top-4 left-4 text-[10px] font-medium tracking-[0.2em] text-neutral-500 uppercase">
            Demo
          </span>
        </div>
      </div>
      <div className="mt-4 flex items-start justify-between gap-4">
        <div>
          <p className="text-[11px] tracking-[0.16em] text-muted-foreground uppercase">
            {product.category}
          </p>
          <h3 className="mt-1 text-sm font-medium tracking-tight">
            {product.name}
          </h3>
        </div>
        <p className="text-sm tabular-nums">{formatCny(product.priceCny)}</p>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">
        {product.qcCount} demo QC photos
      </p>
    </article>
  );
}
