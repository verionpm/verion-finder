"use server";

import { redirect } from "next/navigation";

import { getAdminAccess } from "@/lib/admin/access";
import { buildApprovedImport } from "@/lib/import/approved";
import { assertAdmin, assertMockApproval, planApprovedImport, publicImportError } from "@/lib/import/plan";
import { recordPreviewJob, saveApprovedImport } from "@/lib/import/persist";
import { retrieveForImport } from "@/lib/import/registry";
import type { ProviderProduct } from "@/lib/import/types";
import { validateProviderProduct } from "@/lib/import/validate-provider";
import { lookupProductIdentity, type ProductLookup } from "@/lib/marketplace/lookup";
import {
  parseMarketplaceLink,
  type MarketplaceLinkResult,
} from "@/lib/marketplace/parse-link";
import { createClient } from "@/lib/supabase/server";

export type ImportFormState = {
  url: string;
  parsed: MarketplaceLinkResult;
  lookup: ProductLookup | null;
} | null;

export async function resolveMarketplaceLink(
  _previous: ImportFormState,
  formData: FormData,
): Promise<ImportFormState> {
  const access = await getAdminAccess();
  if (access.status !== "admin") {
    redirect("/admin/import");
  }

  const url = String(formData.get("url") ?? "");
  const parsed = parseMarketplaceLink(url);
  if (!parsed.success) {
    return { url, parsed, lookup: null };
  }

  const lookup = await lookupProductIdentity(parsed.platform, parsed.externalItemId);
  return { url, parsed, lookup };
}

export type ImportPreview = {
  kind: "mock" | "live";
  label: string;
  platform: "weidian" | "taobao" | "1688";
  externalItemId: string;
  canonicalUrl: string;
  rawTitleZh: string;
  translatedTitleEn: string;
  priceCny: string;
  category: string;
  sellerExternalId: string;
  sellerName: string;
  variants: { size: string; color: string; skuIdentifier: string }[];
  retrievedAt: string;
  existing: { id: string; title: string; status: string } | null;
  lookupMessage: string | null;
  jobId: string | null;
  jobMessage: string;
};

export type PreviewState = { preview: ImportPreview } | { error: string } | null;

export async function previewImport(
  _previous: PreviewState,
  formData: FormData,
): Promise<PreviewState> {
  const access = await getAdminAccess();
  const guard = assertAdmin(access.status);
  if (!guard.ok) {
    return { error: guard.message };
  }

  const parsed = parseMarketplaceLink(String(formData.get("url") ?? ""));
  if (!parsed.success) {
    return { error: parsed.message };
  }

  const retrieved = await retrieveForImport(String(formData.get("provider") ?? ""), {
    platform: parsed.platform,
    externalItemId: parsed.externalItemId,
    canonicalUrl: parsed.canonicalUrl,
  });
  if (!retrieved.ok) {
    return { error: retrieved.message };
  }

  const validated = validateProviderProduct(retrieved.product, {
    platform: parsed.platform,
    externalItemId: parsed.externalItemId,
    canonicalUrl: parsed.canonicalUrl,
  });
  if (!validated.ok) {
    return { error: validated.message };
  }

  const lookup = await lookupProductIdentity(parsed.platform, parsed.externalItemId);
  const job =
    validated.product.kind !== "mock"
      ? {
          ok: false as const,
          message: "Live preview was not recorded. Live data cannot be saved yet.",
        }
      : lookup.ok
        ? await recordPreviewJob({
            platform: parsed.platform,
            externalItemId: parsed.externalItemId,
            sourceUrl: parsed.canonicalUrl,
          })
        : { ok: false as const, message: lookup.message };

  return { preview: toPreview(validated.product, lookup, job) };
}

function toPreview(
  product: ProviderProduct,
  lookup: ProductLookup,
  job: { ok: true; id: string } | { ok: false; message: string },
): ImportPreview {
  return {
    kind: product.kind,
    label: product.label,
    platform: product.platform,
    externalItemId: product.externalItemId,
    canonicalUrl: product.sourceUrl,
    rawTitleZh: product.rawTitleZh,
    translatedTitleEn: product.translatedTitleEn ?? "",
    priceCny: product.priceCny === null ? "" : String(product.priceCny),
    category: product.category ?? "",
    sellerExternalId: product.seller?.externalSellerId ?? "",
    sellerName: product.seller?.name ?? "",
    variants: product.variants.map((variant) => ({
      size: variant.size ?? "",
      color: variant.color ?? "",
      skuIdentifier: variant.skuIdentifier ?? "",
    })),
    retrievedAt: product.retrievedAt,
    existing: lookup.ok && lookup.product
      ? {
          id: lookup.product.id,
          title: lookup.product.title,
          status: lookup.product.status,
        }
      : null,
    lookupMessage: lookup.ok ? null : publicImportError(lookup.message),
    jobId: job.ok ? job.id : null,
    jobMessage: job.ok ? "Preview recorded." : job.message,
  };
}

export type SaveState =
  | {
      ok: true;
      productId: string;
      jobId: string | null;
      action: "inserted" | "updated_draft";
    }
  | { ok: false; message: string }
  | null;

export async function approveImport(
  _previous: SaveState,
  formData: FormData,
): Promise<SaveState> {
  const access = await getAdminAccess();
  const guard = assertAdmin(access.status);
  if (!guard.ok) {
    return { ok: false, message: guard.message };
  }

  const parsed = parseMarketplaceLink(String(formData.get("sourceUrl") ?? ""));
  if (!parsed.success) {
    return { ok: false, message: parsed.message };
  }

  const lookup = await lookupProductIdentity(parsed.platform, parsed.externalItemId);
  if (!lookup.ok) {
    return { ok: false, message: publicImportError(lookup.message) };
  }

  const source = assertMockApproval(String(formData.get("providerKind") ?? ""));
  if (!source.ok) {
    return source;
  }

  const plan = planApprovedImport(
    lookup.product ? { status: lookup.product.status } : null,
  );
  if (plan.action === "reject") {
    return { ok: false, message: plan.message };
  }

  const variantCount = Number(formData.get("variantCount") ?? 0);
  const variants = Array.from({ length: Math.min(variantCount, 20) }, (_, index) => ({
    size: String(formData.get(`variantSize${index}`) ?? ""),
    color: String(formData.get(`variantColor${index}`) ?? ""),
    skuIdentifier: String(formData.get(`variantSku${index}`) ?? ""),
  }));

  const approved = buildApprovedImport({
    platform: parsed.platform,
    externalItemId: parsed.externalItemId,
    sourceUrl: parsed.canonicalUrl,
    rawTitleZh: String(formData.get("rawTitleZh") ?? ""),
    translatedTitleEn: String(formData.get("translatedTitleEn") ?? ""),
    category: String(formData.get("category") ?? ""),
    priceCny: String(formData.get("priceCny") ?? ""),
    coverImageUrl: String(formData.get("coverImageUrl") ?? ""),
    sellerExternalId: String(formData.get("sellerExternalId") ?? ""),
    sellerName: String(formData.get("sellerName") ?? ""),
    variants,
    retrievedAt: String(formData.get("retrievedAt") ?? ""),
  });
  if (!approved.ok) {
    return approved;
  }

  return saveApprovedImport(approved.value);
}

export type SignInState = { message: string } | null;

export async function signInAdmin(
  _previous: SignInState,
  formData: FormData,
): Promise<SignInState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!email.includes("@") || password.length < 8) {
    return { message: "Enter the administrator email and password." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    return { message: "Sign-in failed." };
  }

  const access = await getAdminAccess();
  if (access.status !== "admin") {
    await supabase.auth.signOut();
    return { message: "This account is not an administrator." };
  }

  redirect("/admin/import");
}

export async function signOutAdmin() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/admin/import");
}
