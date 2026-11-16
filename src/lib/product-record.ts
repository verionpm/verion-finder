import { getCategory } from "./navigation.ts";

export type GalleryFrame = {
  id: string;
  label: string;
  variant: number;
  imageUrl: string | null;
};

export type QcBatchView = {
  id: string;
  size: string | null;
  weightGrams: number | null;
  inspectedOn: string | null;
  sourceAgent: string | null;
  frames: GalleryFrame[];
};

export type ApprovedAgentLink = {
  agentSlug: string;
  destinationUrl: string;
};

export type CatalogProduct = {
  id: string;
  name: string;
  rawTitleZh: string;
  priceCny: number;
  category: string;
  seller: string;
  platform: string;
  externalItemId: string;
  sizes: string[];
  colors: string[];
  coverImageUrl: string | null;
  qcPhotoCount: number;
  createdAt: string;
  batches: QcBatchView[];
  approvedLinks: ApprovedAgentLink[];
};

type VariantRow = {
  size: string | null;
  color: string | null;
};

type PhotoRow = {
  id: string;
  image_url?: string | null;
  photo_type?: string;
  display_order?: number;
};

type BatchRow = {
  id: string;
  weight_grams: number | null;
  inspected_at: string | null;
  source_agent: string | null;
  product_variants: { size: string | null } | { size: string | null }[] | null;
  qc_photos: PhotoRow[] | null;
};

type LinkRow = {
  agent_slug: string;
  destination_url: string;
  verification_status: string;
};

export type ProductRow = {
  id: string;
  translated_title_en: string;
  raw_title_zh: string;
  category: string;
  price_cny: number | string;
  cover_image_url: string | null;
  platform: string;
  external_item_id: string;
  created_at: string;
  sellers: { name: string } | { name: string }[] | null;
  product_variants: VariantRow[] | null;
  qc_batches: BatchRow[] | null;
  product_links?: LinkRow[] | null;
};

const photoLabels: Record<string, string> = {
  front: "Front",
  back: "Back",
  detail: "Detail",
};

export function safeImageUrl(value: string | null | undefined) {
  if (!value) {
    return null;
  }

  try {
    const url = new URL(value);
    if (url.protocol === "https:" || url.protocol === "http:") {
      return url.toString();
    }
  } catch {
    return null;
  }

  return null;
}

function one<T>(value: T | T[] | null | undefined) {
  if (Array.isArray(value)) {
    return value[0] ?? null;
  }
  return value ?? null;
}

function unique(values: Array<string | null | undefined>) {
  return [...new Set(values.filter((value): value is string => Boolean(value)))];
}

export function mapProduct(row: ProductRow): CatalogProduct {
  const variants = row.product_variants ?? [];
  const batches = (row.qc_batches ?? []).map((batch) => {
    const photos = [...(batch.qc_photos ?? [])].sort(
      (a, b) => (a.display_order ?? 0) - (b.display_order ?? 0),
    );
    const frames = photos.map((photo, index) => ({
      id: photo.id,
      label: photoLabels[photo.photo_type ?? ""] ?? photo.photo_type ?? "Photo",
      variant: index,
      imageUrl: safeImageUrl(photo.image_url),
    }));

    return {
      id: batch.id,
      size: one(batch.product_variants)?.size ?? null,
      weightGrams: batch.weight_grams,
      inspectedOn: batch.inspected_at
        ? batch.inspected_at.slice(0, 10)
        : null,
      sourceAgent: batch.source_agent,
      frames,
    };
  });

  const approvedLinks = (row.product_links ?? [])
    .filter((link) => link.verification_status === "approved")
    .flatMap((link) => {
      const destinationUrl = safeImageUrl(link.destination_url);
      return destinationUrl
        ? [{ agentSlug: link.agent_slug, destinationUrl }]
        : [];
    });

  return {
    id: row.id,
    name: row.translated_title_en,
    rawTitleZh: row.raw_title_zh,
    priceCny: Number(row.price_cny),
    category: row.category,
    seller: one(row.sellers)?.name ?? "Unknown seller",
    platform: row.platform,
    externalItemId: row.external_item_id,
    sizes: unique(variants.map((variant) => variant.size)),
    colors: unique(variants.map((variant) => variant.color)),
    coverImageUrl: safeImageUrl(row.cover_image_url),
    qcPhotoCount: batches.reduce((total, batch) => total + batch.frames.length, 0),
    createdAt: row.created_at,
    batches,
    approvedLinks,
  };
}

export function categoryLabel(category: string) {
  return getCategory(category)?.label ?? category;
}
