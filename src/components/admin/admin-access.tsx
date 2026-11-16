import Link from "next/link";

import { signOutAdmin } from "@/app/admin/actions";
import { SignInForm } from "@/components/admin/sign-in-form";
import { PageContainer } from "@/components/layout/page-container";
import type { AdminAccess } from "@/lib/admin/access";

export function AdminDenied({ access }: { access: Exclude<AdminAccess, { status: "admin" }> }) {
  return (
    <PageContainer className="py-14">
      <p className="text-xs font-medium tracking-[0.22em] text-muted-foreground uppercase">
        Admin
      </p>
      <h1 className="mt-3 text-4xl font-semibold tracking-tight">
        {access.status === "anonymous" ? "Administrator sign-in" : "Administrator access required"}
      </h1>
      <p className="mt-4 max-w-xl text-sm leading-6 text-muted-foreground">
        {access.status === "anonymous"
          ? "Sign in with an Auth user whose app metadata role is admin. The role must not be stored in user metadata."
          : "This signed-in account is not an administrator, so the import tool stays closed."}
      </p>
      {access.status === "anonymous" ? <SignInForm /> : null}
    </PageContainer>
  );
}

export function AdminNav({ email }: { email: string | null }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-6">
      <nav className="flex items-center gap-5 text-sm" aria-label="Admin">
        <Link href="/admin" className="text-muted-foreground hover:text-foreground">
          Admin
        </Link>
        <Link href="/admin/import" className="font-medium">
          Import
        </Link>
      </nav>
      <form action={signOutAdmin} className="flex items-center gap-4">
        {email ? <p className="text-xs text-muted-foreground">{email}</p> : null}
        <button type="submit" className="text-sm underline-offset-4 hover:underline">
          Sign out
        </button>
      </form>
    </div>
  );
}
