import { parseMarketplaceLink } from "../marketplace/parse-link.ts";
import type { ImportIdentity } from "./types.ts";

export const importLimits = {
  maxActive: 10,
  maxPerMinute: 30,
  maxPerDay: 200,
  maxPerUserHour: 20,
} as const;

export type ImportJobState =
  | "queued"
  | "processing"
  | "completed"
  | "failed"
  | "unsupported"
  | "needs_review";

export type StoredImportJob = {
  id: string;
  platform: ImportIdentity["platform"];
  externalItemId: string;
  canonicalUrl: string;
  status: ImportJobState;
  createdAt: number;
  requestedBy: string | null;
};

export type ReserveResult =
  | { ok: true; outcome: "existing_product"; productId: string }
  | { ok: true; outcome: "existing_job" | "queued"; jobId: string; status: ImportJobState }
  | { ok: false; code: "provider_not_configured" | "limit_reached" | "existing_record" | "persistence_failed" };

export type PublicImportResult =
  | ReserveResult
  | {
      ok: false;
      code:
        | "malformed"
        | "unsafe_destination"
        | "unsupported"
        | "unsupported_agent"
        | "missing_item_id"
        | "limit_reached";
    };

type StoredProduct = { id: string; status: "draft" | "published" | "archived" };

export function createImportAllocator(input: {
  identities?: { product: StoredProduct; platform: ImportIdentity["platform"]; externalItemId: string }[];
  providerConfigured?: boolean;
  now?: () => number;
  ids?: () => string;
}) {
  const products = input.identities ?? [];
  const jobs: StoredImportJob[] = [];
  let chain: Promise<void> = Promise.resolve();
  let sequence = 0;
  const now = input.now ?? (() => 0);
  const ids = input.ids ?? (() => `job-${++sequence}`);

  return {
    jobs,
    reserve(identity: ImportIdentity, requestedBy: string | null = null) {
      const run = chain.then(() =>
        allocate(jobs, products, identity, requestedBy, {
          providerConfigured: input.providerConfigured ?? false,
          now: now(),
          id: ids(),
        }),
      );
      chain = run.then(
        () => undefined,
        () => undefined,
      );
      return run;
    },
  };
}

export async function handlePublicImport(
  url: string,
  deps: {
    allowRequest: boolean;
    reserve: (identity: ImportIdentity) => Promise<ReserveResult>;
  },
): Promise<PublicImportResult> {
  if (!deps.allowRequest) {
    return { ok: false, code: "limit_reached" };
  }

  const parsed = parseMarketplaceLink(url);
  if (!parsed.success) {
    return { ok: false, code: parsed.code };
  }

  return deps.reserve({
    platform: parsed.platform,
    externalItemId: parsed.externalItemId,
    canonicalUrl: parsed.canonicalUrl,
  });
}

function allocate(
  jobs: StoredImportJob[],
  products: { product: StoredProduct; platform: ImportIdentity["platform"]; externalItemId: string }[],
  identity: ImportIdentity,
  requestedBy: string | null,
  options: { providerConfigured: boolean; now: number; id: string },
): ReserveResult {
  const product = products.find(
    (item) => item.platform === identity.platform && item.externalItemId === identity.externalItemId,
  );
  if (product?.product.status === "published") {
    return { ok: true, outcome: "existing_product", productId: product.product.id };
  }
  if (product) {
    return { ok: false, code: "existing_record" };
  }

  const active = jobs.find(
    (job) =>
      job.platform === identity.platform &&
      job.externalItemId === identity.externalItemId &&
      (job.status === "queued" || job.status === "processing" || job.status === "needs_review"),
  );
  if (active) {
    return { ok: true, outcome: "existing_job", jobId: active.id, status: active.status };
  }

  if (!options.providerConfigured) {
    return { ok: false, code: "provider_not_configured" };
  }

  const minuteAgo = options.now - 60_000;
  const dayAgo = options.now - 86_400_000;
  const hourAgo = options.now - 3_600_000;
  const activeCount = jobs.filter((job) => job.status === "queued" || job.status === "processing").length;
  const recent = jobs.filter((job) => job.createdAt > minuteAgo).length;
  const today = jobs.filter((job) => job.createdAt > dayAgo).length;
  const byUser =
    requestedBy === null
      ? 0
      : jobs.filter((job) => job.requestedBy === requestedBy && job.createdAt > hourAgo).length;

  if (
    activeCount >= importLimits.maxActive ||
    recent >= importLimits.maxPerMinute ||
    today >= importLimits.maxPerDay ||
    (requestedBy !== null && byUser >= importLimits.maxPerUserHour)
  ) {
    return { ok: false, code: "limit_reached" };
  }

  const job: StoredImportJob = {
    id: options.id,
    platform: identity.platform,
    externalItemId: identity.externalItemId,
    canonicalUrl: identity.canonicalUrl,
    status: "queued",
    createdAt: options.now,
    requestedBy,
  };
  jobs.push(job);
  return { ok: true, outcome: "queued", jobId: job.id, status: "queued" };
}
