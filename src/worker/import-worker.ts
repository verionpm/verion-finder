import { existsSync, readFileSync } from "node:fs";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { approvedImageHosts } from "../lib/import/images.ts";
import { publicImportError } from "../lib/import/plan.ts";
import { importAvailability, retrieveForImport } from "../lib/import/registry.ts";
import type { PublishableListing } from "../lib/import/publish-rules.ts";
import { processQueuedImport, type SettleAction } from "../lib/import/worker-step.ts";

const visibilitySeconds = 120;

export async function runImportWorker(options: { once?: boolean; supabase?: SupabaseClient } = {}) {
  const supabase = options.supabase ?? createWorkerClient();
  do {
    const worked = await runImportOnce(supabase);
    if (options.once) {
      return worked;
    }
    if (!worked) {
      await delay(2000);
    }
  } while (!options.once);
  return false;
}

export async function runImportOnce(supabase: SupabaseClient) {
  const claimed = await supabase.rpc("claim_product_import", {
    p_visibility_seconds: visibilitySeconds,
  });
  if (claimed.error) {
    console.error(publicImportError(claimed.error.message));
    return false;
  }

  const message = readClaim(claimed.data);
  if (!message) {
    return false;
  }

  const availability = importAvailability();
  const action = await processQueuedImport({
    attempt: message.attempt,
    providerConfigured: availability.liveReady,
    imageHosts: approvedImageHosts(),
    findProduct: async () => {
      const found = await supabase
        .from("products")
        .select("id, status")
        .eq("platform", message.platform)
        .eq("external_item_id", message.externalItemId)
        .maybeSingle();
      if (found.error || !found.data) {
        return null;
      }
      return { id: String(found.data.id), status: String(found.data.status) };
    },
    retrieve: () =>
      retrieveForImport(availability.providerSlug ?? "", {
        platform: message.platform,
        externalItemId: message.externalItemId,
        canonicalUrl: message.canonicalUrl,
      }),
    settle: (decision) => settle(supabase, message.messageId, message.jobId, decision),
  });

  console.log(`Import ${message.jobId} finished as ${action.status}.`);
  return true;
}

async function settle(
  supabase: SupabaseClient,
  messageId: number,
  jobId: string,
  action: SettleAction,
) {
  const listing = action.status === "completed" && "listing" in action ? action.listing : null;
  const existingProductId = action.status === "completed" && "productId" in action ? action.productId : null;
  const settled = await supabase.rpc("settle_product_import", {
    p_message_id: messageId,
    p_job_id: jobId,
    p_status: action.status,
    p_error_code: "errorCode" in action ? action.errorCode : null,
    p_delay_seconds: "delaySeconds" in action ? action.delaySeconds : 0,
    p_existing_product_id: existingProductId,
    p_product: listing ? listingPayload(listing) : null,
  });
  if (settled.error) {
    console.error(publicImportError(settled.error.message));
  }
}

function listingPayload(listing: PublishableListing) {
  return {
    rawTitleZh: listing.rawTitleZh,
    translatedTitleEn: listing.translatedTitleEn,
    category: listing.category,
    priceCny: listing.priceCny,
    coverImageUrl: listing.coverImageUrl,
    sellerExternalId: listing.sellerExternalId,
    sellerName: listing.sellerName,
    variants: listing.variants.map((variant) => ({
      size: variant.size,
      color: variant.color,
      sku: variant.skuIdentifier,
    })),
  };
}

function readClaim(data: unknown): {
  messageId: number;
  jobId: string;
  platform: "weidian" | "taobao" | "1688";
  externalItemId: string;
  canonicalUrl: string;
  attempt: number;
} | null {
  const row = data && typeof data === "object" ? (data as { message?: unknown }) : null;
  const message = row?.message && typeof row.message === "object"
    ? (row.message as {
        messageId?: unknown;
        jobId?: unknown;
        platform?: unknown;
        externalItemId?: unknown;
        canonicalUrl?: unknown;
        attempt?: unknown;
      })
    : null;
  if (
    !message ||
    typeof message.messageId !== "number" ||
    typeof message.jobId !== "string" ||
    (message.platform !== "weidian" && message.platform !== "taobao" && message.platform !== "1688") ||
    typeof message.externalItemId !== "string" ||
    typeof message.canonicalUrl !== "string" ||
    typeof message.attempt !== "number"
  ) {
    return null;
  }
  return {
    messageId: message.messageId,
    jobId: message.jobId,
    platform: message.platform,
    externalItemId: message.externalItemId,
    canonicalUrl: message.canonicalUrl,
    attempt: message.attempt,
  };
}

function createWorkerClient() {
  loadLocalEnv();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secret = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !secret) {
    throw new Error(
      "The import worker needs NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY on the worker host.",
    );
  }
  return createClient(url, secret, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function loadLocalEnv() {
  if (!existsSync(".env.local")) {
    return;
  }
  const lines = readFileSync(".env.local", "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#") || !trimmed.includes("=")) {
      continue;
    }
    const eq = trimmed.indexOf("=");
    const key = trimmed.slice(0, eq).trim();
    if (!key || process.env[key]) {
      continue;
    }
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith("\"") && value.endsWith("\"")) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    process.env[key] = value;
  }
}

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

if (process.argv[1]?.split("\\").join("/").endsWith("src/worker/import-worker.ts")) {
  runImportWorker({ once: process.argv.includes("--once") }).catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : "The import worker stopped.");
    process.exitCode = 1;
  });
}
