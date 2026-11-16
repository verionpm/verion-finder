import type { Metadata } from "next";
import { Suspense } from "react";

import { AdminDenied, AdminNav } from "@/components/admin/admin-access";
import { PageContainer } from "@/components/layout/page-container";
import { getAdminAccess } from "@/lib/admin/access";

export const metadata: Metadata = {
  title: "Admin",
  description: "Administrator tools for Verion Finder.",
};

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <PageContainer className="py-14">
          <p className="text-sm text-muted-foreground">Loading admin.</p>
        </PageContainer>
      }
    >
      <AdminHome />
    </Suspense>
  );
}

async function AdminHome() {
  const access = await getAdminAccess();
  if (access.status !== "admin") {
    return <AdminDenied access={access} />;
  }

  return (
    <PageContainer className="py-14">
      <AdminNav email={access.email} />
      <h1 className="mt-8 text-4xl font-semibold tracking-tight">Admin</h1>
      <p className="mt-4 max-w-xl text-sm leading-6 text-muted-foreground">
        Resolve a marketplace link before any product is imported. Catalog
        writing stays disabled.
      </p>
    </PageContainer>
  );
}
