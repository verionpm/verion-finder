import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { AdminDenied, AdminNav } from "@/components/admin/admin-access";
import { PageContainer } from "@/components/layout/page-container";
import { getAdminAccess } from "@/lib/admin/access";
import { parseMarketplaceLink } from "@/lib/marketplace/parse-link";
import { isProductId } from "@/lib/products";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Admin product",
};

type AdminProductPageProps = {
  params: Promise<{ id: string }>;
};

export default function AdminProductPage({ params }: AdminProductPageProps) {
  return (
    <Suspense
      fallback={
        <PageContainer className="py-14">
          <p className="text-sm text-muted-foreground">Loading product record.</p>
        </PageContainer>
      }
    >
      <AdminProduct params={params} />
    </Suspense>
  );
}

async function AdminProduct({ params }: AdminProductPageProps) {
  const access = await getAdminAccess();
  if (access.status !== "admin") {
    return <AdminDenied access={access} />;
  }

  const { id } = await params;
  if (!isProductId(id)) {
    return <MissingRecord email={access.email} />;
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("products")
    .select(
      "id, platform, external_item_id, translated_title_en, raw_title_zh, status, price_cny",
    )
    .eq("id", id)
    .maybeSingle();

  if (error) {
    return (
      <PageContainer className="py-14">
        <AdminNav email={access.email} />
        <h1 className="mt-8 text-4xl font-semibold tracking-tight">Record unavailable</h1>
        <p className="mt-4 text-sm text-muted-foreground">{error.message}</p>
      </PageContainer>
    );
  }

  if (!data) {
    return <MissingRecord email={access.email} />;
  }

  const parsed =
    data.platform === "weidian" || data.platform === "taobao" || data.platform === "1688"
      ? parseMarketplaceLink(
          data.platform === "weidian"
            ? `https://weidian.com/item.html?itemID=${data.external_item_id}`
            : data.platform === "taobao"
              ? `https://item.taobao.com/item.htm?id=${data.external_item_id}`
              : `https://detail.1688.com/offer/${data.external_item_id}.html`,
        )
      : null;

  return (
    <PageContainer className="py-14">
      <AdminNav email={access.email} />
      <Link
        href="/admin/import"
        className="mt-8 inline-block text-sm text-muted-foreground hover:text-foreground"
      >
        Back to import
      </Link>
      <h1 className="mt-4 text-4xl font-semibold tracking-tight">
        {data.translated_title_en}
      </h1>
      <dl className="mt-8 max-w-2xl space-y-3 text-sm">
        <Row label="Status" value={data.status} />
        <Row label="Platform" value={data.platform} />
        <Row label="Product ID" value={data.external_item_id} />
        <Row label="Original title" value={data.raw_title_zh} />
        <Row label="Price CNY" value={String(data.price_cny)} />
        {parsed?.success ? <Row label="Canonical URL" value={parsed.canonicalUrl} /> : null}
      </dl>
    </PageContainer>
  );
}

function MissingRecord({ email }: { email: string | null }) {
  return (
    <PageContainer className="py-14">
      <AdminNav email={email} />
      <h1 className="mt-8 text-4xl font-semibold tracking-tight">Product record not found</h1>
      <p className="mt-4 text-sm text-muted-foreground">
        No visible product row uses this id.
      </p>
    </PageContainer>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-6 border-b border-border py-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="break-all text-right">{value}</dd>
    </div>
  );
}
