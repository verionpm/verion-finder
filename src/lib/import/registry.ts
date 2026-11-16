import { verifiedHttpContract } from "./http-contract.ts";
import { readHttpProviderConfig, type HttpProviderConfig } from "./http-config.ts";
import { createRequestLimiter, retrieveFromHttpProvider } from "./http-provider.ts";
import { mockProvider } from "./mock-provider.ts";
import type { ImportIdentity, ProviderProduct } from "./types.ts";

type Env = Record<string, string | undefined>;

export type ImportAvailability = {
  mockEnabled: boolean;
  liveReady: boolean;
  providerSlug: string | null;
  message: string;
};

const limiters = new Map<string, { allow(): boolean }>();

export function importAvailability(env: Env = process.env): ImportAvailability {
  const config = readHttpProviderConfig(env);
  const contract = config.status === "ready" ? verifiedHttpContract(config.config.slug) : null;
  const mockEnabled = env.NODE_ENV !== "production";

  return {
    mockEnabled,
    liveReady: Boolean(contract),
    providerSlug: config.status === "ready" ? config.config.slug : null,
    message: availabilityMessage(config, Boolean(contract)),
  };
}

export function liveProviderMessage(env: Env = process.env) {
  return importAvailability(env).message;
}

export async function retrieveForImport(
  requested: string,
  identity: ImportIdentity,
  env: Env = process.env,
): Promise<{ ok: true; product: ProviderProduct } | { ok: false; message: string }> {
  if (requested === "mock") {
    if (env.NODE_ENV === "production") {
      return {
        ok: false,
        message: "The mock provider is only available during local development.",
      };
    }
    return { ok: true, product: await mockProvider.retrieve(identity) };
  }

  const config = readHttpProviderConfig(env);
  if (config.status === "unconfigured") {
    return {
      ok: false,
      message: "No live import provider is configured. Real marketplace imports are unavailable.",
    };
  }
  if (config.status === "invalid") {
    return { ok: false, message: `${config.message} No marketplace request was sent.` };
  }
  if (requested !== config.config.slug) {
    return {
      ok: false,
      message: "That provider is not configured. No marketplace request was sent.",
    };
  }

  const contract = verifiedHttpContract(config.config.slug);
  if (!contract) {
    return {
      ok: false,
      message: `Provider “${config.config.name}” is configured, but its API documentation and response format have not been verified. No marketplace request was sent.`,
    };
  }

  return retrieveFromHttpProvider({
    config: config.config,
    contract,
    identity,
    limiter: limiterFor(config.config),
  });
}

function limiterFor(config: HttpProviderConfig) {
  const key = `${config.slug}:${config.rateLimit}:${config.rateWindowMs}`;
  const existing = limiters.get(key);
  if (existing) {
    return existing;
  }
  const created = createRequestLimiter(config.rateLimit, config.rateWindowMs);
  limiters.set(key, created);
  return created;
}

function availabilityMessage(
  config: ReturnType<typeof readHttpProviderConfig>,
  verified: boolean,
) {
  if (config.status === "unconfigured") {
    return "No live import provider is configured. Real marketplace imports are unavailable.";
  }
  if (config.status === "invalid") {
    return `${config.message} No marketplace request was sent.`;
  }
  if (!verified) {
    return `Provider “${config.config.name}” is configured, but its API documentation and response format have not been verified. No marketplace request was sent.`;
  }
  return `Live provider “${config.config.name}” can be previewed. Saving a live listing stays disabled until that import has been verified.`;
}
