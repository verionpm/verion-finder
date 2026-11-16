import { headers } from "next/headers";

import { createRequestLimiter } from "@/lib/import/http-provider";
import { publicImportError } from "@/lib/import/plan";
import { handlePublicImport, type PublicImportResult, type ReserveResult } from "@/lib/import/public-import";
import { importAvailability } from "@/lib/import/registry";
import type { ImportIdentity } from "@/lib/import/types";
import { lookupProductIdentity } from "@/lib/marketplace/lookup";
import { createClient } from "@/lib/supabase/server";

const ipWindows = new Map<string, ReturnType<typeof createRequestLimiter>>();
const userWindows = new Map<string, ReturnType<typeof createRequestLimiter>>();
const readWindows = new Map<string, ReturnType<typeof createRequestLimiter>>();

export async function requestPublicImport(url: string): Promise<PublicImportResult> {
  const headerList = await headers();
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = typeof data?.claims?.sub === "string" ? data.claims.sub : null;
  const key = clientKey(headerList);
  const allowRequest = allow(ipWindows, key, 10, 10 * 60 * 1000) && (userId === null || allow(userWindows, userId, 20, 60 * 60 * 1000));

  return handlePublicImport(url, {
    allowRequest,
    reserve: (identity) => reserveImport(supabase, identity),
  });
}

export async function readPublicImportJob(jobId: string) {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(jobId)) {
    return { ok: false as const, code: "not_found" as const };
  }

  const headerList = await headers();
  if (!allow(readWindows, clientKey(headerList), 60, 60 * 1000)) {
    return { ok: false as const, code: "limit_reached" as const };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("public_import_job_status", { p_job_id: jobId });
  if (error) {
    return {
      ok: false as const,
      code: "persistence_failed" as const,
      message: publicImportError(error.message),
    };
  }

  const row = data && typeof data === "object"
    ? (data as { ok?: unknown; status?: unknown; errorCode?: unknown; productId?: unknown })
    : null;
  if (row?.ok !== true || typeof row.status !== "string") {
    return { ok: false as const, code: "not_found" as const };
  }

  return {
    ok: true as const,
    status: row.status,
    errorCode: typeof row.errorCode === "string" ? row.errorCode : null,
    productId: typeof row.productId === "string" ? row.productId : null,
  };
}

async function reserveImport(
  supabase: Awaited<ReturnType<typeof createClient>>,
  identity: ImportIdentity,
): Promise<ReserveResult> {
  const lookup = await lookupProductIdentity(identity.platform, identity.externalItemId);
  if (!lookup.ok) {
    return { ok: false, code: "persistence_failed" };
  }
  if (lookup.product?.status === "published") {
    return { ok: true, outcome: "existing_product", productId: lookup.product.id };
  }
  if (lookup.product) {
    return { ok: false, code: "existing_record" };
  }
  if (!importAvailability().liveReady) {
    return { ok: false, code: "provider_not_configured" };
  }

  const { data, error } = await supabase.rpc("request_product_import", {
    p_platform: identity.platform,
    p_external_item_id: identity.externalItemId,
    p_canonical_url: identity.canonicalUrl,
  });
  if (error) {
    return { ok: false, code: "persistence_failed" };
  }

  const row = data && typeof data === "object"
    ? (data as { ok?: unknown; outcome?: unknown; productId?: unknown; jobId?: unknown; status?: unknown; code?: unknown })
    : null;
  if (row?.ok === true && row.outcome === "existing_product" && typeof row.productId === "string") {
    return { ok: true, outcome: "existing_product", productId: row.productId };
  }
  if (
    row?.ok === true &&
    (row.outcome === "existing_job" || row.outcome === "queued") &&
    typeof row.jobId === "string"
  ) {
    const status = row.status === "processing" || row.status === "needs_review" ? row.status : "queued";
    return { ok: true, outcome: row.outcome, jobId: row.jobId, status };
  }
  if (row?.ok === false && (row.code === "provider_not_configured" || row.code === "limit_reached" || row.code === "existing_record")) {
    return { ok: false, code: row.code };
  }
  return { ok: false, code: "persistence_failed" };
}

function allow(
  map: Map<string, ReturnType<typeof createRequestLimiter>>,
  key: string,
  limit: number,
  windowMs: number,
) {
  const existing = map.get(key);
  const limiter = existing ?? createRequestLimiter(limit, windowMs);
  if (!existing) {
    map.set(key, limiter);
  }
  return limiter.allow();
}

function clientKey(headerList: Headers) {
  const forwarded = headerList.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || headerList.get("x-real-ip")?.trim() || "unknown";
}
