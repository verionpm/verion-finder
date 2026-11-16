"use server";

import { redirect } from "next/navigation";

import { requestPublicImport } from "@/lib/import/request-public";
import { publicImportMessage } from "@/lib/import/status-copy";

export async function submitProductImport(_previous: { title: string; body: string } | null, formData: FormData) {
  const result = await requestPublicImport(String(formData.get("url") ?? ""));
  if (result.ok && result.outcome === "existing_product") {
    redirect(`/product/${result.productId}`);
  }
  if (result.ok) {
    redirect(`/import/${result.jobId}`);
  }
  return publicImportMessage(result);
}
