import type { HttpRetrieval } from "./http-provider.ts";
import { assessAutomaticPublication, type PublishableListing } from "./publish-rules.ts";
import type { ImportIdentity } from "./types.ts";

export const maxImportAttempts = 5;

export type ImportErrorCode =
  | "provider_not_configured"
  | "provider_timeout"
  | "provider_unavailable"
  | "provider_rate_limited"
  | "provider_auth"
  | "product_not_found"
  | "invalid_metadata"
  | "mock_rejected"
  | "existing_record"
  | "persistence_failed";

export type SettleAction =
  | { status: "queued"; errorCode: ImportErrorCode; delaySeconds: number }
  | { status: "failed"; errorCode: ImportErrorCode }
  | { status: "needs_review"; errorCode: "invalid_metadata" | "existing_record" }
  | { status: "completed"; productId: string; listing?: undefined }
  | { status: "completed"; productId?: undefined; listing: PublishableListing };

export function retryDelaySeconds(attempt: number) {
  return Math.min(300, 15 * 2 ** Math.max(0, attempt - 1));
}

export function classifyProviderFailure(message: string): {
  code: ImportErrorCode;
  retryable: boolean;
} {
  if (/not been verified|not configured|no live import provider|configuration is missing|not implemented/i.test(message)) {
    return { code: "provider_not_configured", retryable: false };
  }
  if (/did not respond in time/i.test(message)) {
    return { code: "provider_timeout", retryable: true };
  }
  if (/rate limit/i.test(message)) {
    return { code: "provider_rate_limited", retryable: true };
  }
  if (/rejected the credentials/i.test(message)) {
    return { code: "provider_auth", retryable: false };
  }
  if (/no listing/i.test(message)) {
    return { code: "product_not_found", retryable: false };
  }
  if (/unavailable/i.test(message)) {
    return { code: "provider_unavailable", retryable: true };
  }
  return { code: "invalid_metadata", retryable: false };
}

export async function processQueuedImport(input: {
  attempt: number;
  providerConfigured: boolean;
  retrieve: () => Promise<HttpRetrieval>;
  findProduct: () => Promise<{ id: string; status: string } | null>;
  imageHosts: readonly string[];
  settle: (action: SettleAction) => Promise<void>;
}): Promise<SettleAction> {
  const existing = await input.findProduct();
  if (existing?.status === "published") {
    const action = { status: "completed" as const, productId: existing.id };
    await input.settle(action);
    return action;
  }
  if (existing) {
    const action = { status: "needs_review" as const, errorCode: "existing_record" as const };
    await input.settle(action);
    return action;
  }

  if (!input.providerConfigured) {
    const action = { status: "failed" as const, errorCode: "provider_not_configured" as const };
    await input.settle(action);
    return action;
  }

  const retrieved = await input.retrieve();
  if (!retrieved.ok) {
    const failure = classifyProviderFailure(retrieved.message);
    const action = failure.retryable
      ? retryOrFail(input.attempt, failure.code)
      : terminalFailure(failure.code);
    await input.settle(action);
    return action;
  }

  const assessed = assessAutomaticPublication(retrieved.product, input.imageHosts);
  if (assessed.action === "reject") {
    const action = { status: "failed" as const, errorCode: assessed.code };
    await input.settle(action);
    return action;
  }
  if (assessed.action === "needs_review") {
    const action = { status: "needs_review" as const, errorCode: assessed.code };
    await input.settle(action);
    return action;
  }

  const action = { status: "completed" as const, listing: assessed.listing };
  await input.settle(action);
  return action;
}

function retryOrFail(attempt: number, errorCode: ImportErrorCode): SettleAction {
  if (attempt >= maxImportAttempts) {
    return { status: "failed", errorCode };
  }
  return { status: "queued", errorCode, delaySeconds: retryDelaySeconds(attempt) };
}

function terminalFailure(code: ImportErrorCode): SettleAction {
  if (code === "invalid_metadata") {
    return { status: "needs_review", errorCode: "invalid_metadata" };
  }
  return { status: "failed", errorCode: code };
}

export function jobIdentity(job: {
  platform: ImportIdentity["platform"];
  externalItemId: string;
  canonicalUrl: string;
}): ImportIdentity {
  return job;
}
