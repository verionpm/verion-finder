import type { ImportErrorCode } from "./worker-step.ts";
import type { ImportJobState, PublicImportResult } from "./public-import.ts";

export function publicImportMessage(result: Extract<PublicImportResult, { ok: false }>) {
  if (result.code === "limit_reached") {
    return {
      title: "Rate limit reached",
      body: "Too many import requests were submitted. Wait a few minutes and paste the link again.",
    };
  }
  if (result.code === "provider_not_configured") {
    return {
      title: "Provider not configured",
      body: "No authorized marketplace provider is configured, so the listing was not fetched. Nothing was published.",
    };
  }
  if (result.code === "persistence_failed") {
    return {
      title: "Import storage is not ready",
      body: "Run the public import migration in the Supabase SQL editor, then paste the link again.",
    };
  }
  if (result.code === "existing_record") {
    return {
      title: "Already stored",
      body: "This product is already stored and was not changed.",
    };
  }
  if (result.code === "unsupported" || result.code === "unsupported_agent") {
    return {
      title: "Unsupported link",
      body: "This link is not a supported Weidian, Taobao, or 1688 product URL.",
    };
  }
  if (result.code === "missing_item_id") {
    return {
      title: "Product id missing",
      body: "The marketplace link does not include a product id. Nothing was fetched.",
    };
  }
  if (result.code === "unsafe_destination") {
    return {
      title: "Link not accepted",
      body: "Only public HTTPS marketplace links are accepted. The address was not fetched.",
    };
  }
  return {
    title: "Link not accepted",
    body: "This is not a valid product URL. Check the address and try again.",
  };
}

export function jobStatusView(status: ImportJobState, errorCode: ImportErrorCode | null) {
  if (status === "queued" || status === "processing") {
    return {
      title: "Importing product",
      body: "The import is queued. This page checks progress for about two minutes, then asks you to refresh.",
      terminal: false,
    };
  }
  if (status === "completed") {
    return {
      title: "Import completed",
      body: "The product listing was published from the provider response.",
      terminal: true,
    };
  }
  if (status === "needs_review") {
    return {
      title: "Manual review required",
      body: "The listing is missing required information or matches an existing record. It was not published or changed.",
      terminal: true,
    };
  }
  if (status === "unsupported") {
    return {
      title: "Unsupported link",
      body: "This marketplace link cannot be imported.",
      terminal: true,
    };
  }
  if (errorCode === "product_not_found") {
    return {
      title: "Product not found",
      body: "The provider has no listing for this product. Nothing was published.",
      terminal: true,
    };
  }
  if (errorCode === "provider_rate_limited") {
    return {
      title: "Rate limit reached",
      body: "The provider or import queue is limiting requests. Wait a few minutes and paste the link again.",
      terminal: true,
    };
  }
  if (
    errorCode === "provider_unavailable" ||
    errorCode === "provider_timeout" ||
    errorCode === "provider_auth"
  ) {
    return {
      title: "Provider unavailable",
      body: "The marketplace provider did not return a listing. Wait a few minutes and paste the link again.",
      terminal: true,
    };
  }
  if (errorCode === "provider_not_configured") {
    return {
      title: "Provider not configured",
      body: "No authorized marketplace provider is configured, so the listing was not fetched.",
      terminal: true,
    };
  }
  return {
    title: "Import failed",
    body: "The import stopped before a product was published. Paste the link again later if the provider is available.",
    terminal: true,
  };
}
