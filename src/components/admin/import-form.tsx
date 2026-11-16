"use client";

import { useActionState } from "react";
import Link from "next/link";

import { resolveMarketplaceLink, type ImportFormState } from "@/app/admin/actions";
import { ImportPreview } from "@/components/admin/import-preview";
import type { ImportAvailability } from "@/lib/import/registry";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function ImportForm({
  availability,
}: {
  availability: ImportAvailability;
}) {
  const [state, action, pending] = useActionState<ImportFormState, FormData>(
    resolveMarketplaceLink,
    null,
  );
  const parsed = state?.parsed;

  return (
    <div>
      <form action={action} className="mt-8 flex flex-col gap-3 sm:flex-row">
        <label htmlFor="marketplace-url" className="sr-only">
          Marketplace URL
        </label>
        <Input
          id="marketplace-url"
          name="url"
          type="url"
          required
          defaultValue={state?.url ?? ""}
          placeholder="Paste an HTTPS marketplace link"
          className="h-14 flex-1 rounded-full px-4"
        />
        <Button type="submit" disabled={pending} className="h-14 rounded-full px-6">
          {pending ? "Resolving" : "Resolve Link"}
        </Button>
      </form>

      {parsed ? (
        <div className="mt-8 rounded-2xl border border-border p-6" role="status">
          {parsed.success ? (
            <ResolvedLink state={state} availability={availability} />
          ) : (
            <>
              <p className="text-xs font-medium tracking-[0.16em] text-muted-foreground uppercase">
                {parsed.code === "unsupported" || parsed.code === "unsupported_agent"
                  ? "Unsupported"
                  : "Error"}
              </p>
              <h2 className="mt-3 text-2xl font-semibold tracking-tight">
                {parsed.message}
              </h2>
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}

function ResolvedLink({
  state,
  availability,
}: {
  state: ImportFormState;
  availability: ImportAvailability;
}) {
  if (!state?.parsed.success) {
    return null;
  }

  const { parsed, lookup } = state;

  return (
    <>
      <p className="text-xs font-medium tracking-[0.16em] text-muted-foreground uppercase">
        Supported
      </p>
      <dl className="mt-4 space-y-3 text-sm">
        <div className="flex justify-between gap-6">
          <dt className="text-muted-foreground">Platform</dt>
          <dd>{parsed.platform}</dd>
        </div>
        <div className="flex justify-between gap-6">
          <dt className="text-muted-foreground">Product ID</dt>
          <dd className="break-all text-right">{parsed.externalItemId}</dd>
        </div>
        <div className="grid gap-2">
          <dt className="text-muted-foreground">Canonical URL</dt>
          <dd className="break-all">{parsed.canonicalUrl}</dd>
        </div>
      </dl>
      <div className="mt-6 border-t border-border pt-6">
        {lookup === null ? null : lookup.ok && lookup.product ? (
          <>
            <h2 className="text-2xl font-semibold tracking-tight">
              This product is already stored
            </h2>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              {lookup.product.title} · {lookup.product.status}. Nothing was changed.
            </p>
            <Link
              href={`/admin/products/${lookup.product.id}`}
              className="mt-4 inline-flex h-11 items-center rounded-full border border-border px-5 text-sm"
            >
              Open admin record
            </Link>
          </>
        ) : lookup.ok ? (
          <>
            <h2 className="text-2xl font-semibold tracking-tight">Ready for import</h2>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              No stored product uses this platform and item id. Import has not started.
            </p>
          </>
        ) : (
          <>
            <h2 className="text-2xl font-semibold tracking-tight">Lookup failed</h2>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">{lookup.message}</p>
          </>
        )}
        {lookup ? (
          <ImportPreview
            url={parsed.canonicalUrl}
            availability={availability}
            identityKnown={lookup.ok}
            existing={
              lookup.ok && lookup.product
                ? {
                    id: lookup.product.id,
                    title: lookup.product.title,
                    status: lookup.product.status,
                  }
                : null
            }
          />
        ) : null}
      </div>
    </>
  );
}
