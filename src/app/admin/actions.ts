"use server";

import { redirect } from "next/navigation";

import { getAdminAccess } from "@/lib/admin/access";
import { lookupProductIdentity } from "@/lib/marketplace/lookup";
import {
  parseMarketplaceLink,
  type MarketplaceLinkResult,
} from "@/lib/marketplace/parse-link";
import type { ProductLookup } from "@/lib/marketplace/lookup";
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
