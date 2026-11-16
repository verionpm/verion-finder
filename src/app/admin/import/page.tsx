import type { Metadata } from "next";
import { Suspense } from "react";

import { AdminDenied, AdminNav } from "@/components/admin/admin-access";
import { ImportForm } from "@/components/admin/import-form";
import { PageContainer } from "@/components/layout/page-container";
import { getAdminAccess } from "@/lib/admin/access";

export const metadata: Metadata = {
  title: "Import",
  description: "Resolve a marketplace link against the stored catalog.",
};

export default function ImportPage() {
  return (
    <Suspense
      fallback={
        <PageContainer className="py-14">
          <p className="text-sm text-muted-foreground">Loading import.</p>
        </PageContainer>
      }
    >
      <ImportScreen />
    </Suspense>
  );
}

async function ImportScreen() {
  const access = await getAdminAccess();
  if (access.status !== "admin") {
    return <AdminDenied access={access} />;
  }

  return (
    <PageContainer className="py-14">
      <AdminNav email={access.email} />
      <p className="mt-8 text-xs font-medium tracking-[0.22em] text-muted-foreground uppercase">
        Import
      </p>
      <h1 className="mt-3 text-4xl font-semibold tracking-tight">Resolve a marketplace link</h1>
      <p className="mt-4 max-w-2xl text-sm leading-6 text-muted-foreground">
        Paste a direct Weidian, Taobao, or 1688 product URL. The resolver checks
        the stored catalog and does not open the link or create a product.
      </p>
      <ImportForm />
    </PageContainer>
  );
}
