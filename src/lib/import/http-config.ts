import { isPublicHostname } from "./images.ts";

export type HttpProviderConfig = {
  slug: string;
  name: string;
  baseUrl: string;
  credential: string;
  timeoutMs: number;
  rateLimit: number;
  rateWindowMs: number;
};

export type HttpConfigResult =
  | { status: "unconfigured" }
  | { status: "invalid"; message: string }
  | { status: "ready"; config: HttpProviderConfig };

const slugPattern = /^[a-z][a-z0-9-]{0,40}$/;

export function readHttpProviderConfig(
  env: Record<string, string | undefined>,
): HttpConfigResult {
  const slug = env.IMPORT_PROVIDER?.trim() ?? "";
  const base = env.IMPORT_PROVIDER_BASE_URL?.trim() ?? "";
  const credential = env.IMPORT_PROVIDER_API_KEY?.trim() ?? "";
  const name = env.IMPORT_PROVIDER_NAME?.trim() ?? "";
  const timeoutRaw = env.IMPORT_PROVIDER_TIMEOUT_MS?.trim() ?? "";
  const rateRaw = env.IMPORT_PROVIDER_RATE_LIMIT?.trim() ?? "";
  const windowRaw = env.IMPORT_PROVIDER_RATE_WINDOW_SECONDS?.trim() ?? "";

  if (!slug && !base && !credential && !name && !timeoutRaw && !rateRaw && !windowRaw) {
    return { status: "unconfigured" };
  }

  const missing: string[] = [];
  if (!slug) {
    missing.push("provider name");
  }
  if (!base) {
    missing.push("API base URL");
  }
  if (!credential) {
    missing.push("API credential");
  }
  if (missing.length > 0) {
    return {
      status: "invalid",
      message: `The live provider configuration is missing: ${missing.join(", ")}.`,
    };
  }

  if (!slugPattern.test(slug) || slug === "mock") {
    return {
      status: "invalid",
      message: "The provider name must be a lowercase slug other than mock.",
    };
  }

  if (name.length > 80 || /mock/i.test(name)) {
    return { status: "invalid", message: "The provider display name cannot be used." };
  }

  const baseUrl = publicBaseUrl(base);
  if (!baseUrl) {
    return {
      status: "invalid",
      message: "The provider base URL must be a public HTTPS address.",
    };
  }

  if (credential.length > 500 || /[\r\n]/.test(credential) || baseUrl.includes(credential)) {
    return { status: "invalid", message: "The provider credential is not valid." };
  }

  const timeoutMs = timeoutRaw ? Number(timeoutRaw) : 8_000;
  if (!Number.isInteger(timeoutMs) || timeoutMs < 1_000 || timeoutMs > 30_000) {
    return {
      status: "invalid",
      message: "The provider timeout must be between 1000 and 30000 milliseconds.",
    };
  }

  const rateLimit = rateRaw ? Number(rateRaw) : 30;
  const windowSeconds = windowRaw ? Number(windowRaw) : 60;
  if (
    !Number.isInteger(rateLimit) ||
    rateLimit < 1 ||
    rateLimit > 1_000 ||
    !Number.isInteger(windowSeconds) ||
    windowSeconds < 1 ||
    windowSeconds > 3_600
  ) {
    return { status: "invalid", message: "The provider rate limit is not valid." };
  }

  return {
    status: "ready",
    config: {
      slug,
      name: name || slug,
      baseUrl,
      credential,
      timeoutMs,
      rateLimit,
      rateWindowMs: windowSeconds * 1_000,
    },
  };
}

function publicBaseUrl(value: string) {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }

  if (
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    url.port ||
    url.search ||
    url.hash ||
    !isPublicHostname(url.hostname)
  ) {
    return null;
  }

  const path = url.pathname.replace(/\/+$/, "");
  if (path.split("/").includes("..")) {
    return null;
  }

  return `${url.origin}${path}`;
}
