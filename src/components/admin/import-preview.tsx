"use client";

import { useActionState } from "react";
import Link from "next/link";

import {
  approveImport,
  previewImport,
  type ImportPreview as ImportPreviewData,
  type PreviewState,
  type SaveState,
} from "@/app/admin/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { ImportAvailability } from "@/lib/import/registry";
import { categories } from "@/lib/navigation";

export function ImportPreview({
  url,
  availability,
  existing,
  identityKnown,
}: {
  url: string;
  availability: ImportAvailability;
  existing: { id: string; title: string; status: string } | null;
  identityKnown: boolean;
}) {
  const [previewState, previewAction, previewPending] = useActionState<PreviewState, FormData>(
    previewImport,
    null,
  );
  const preview = previewState && "preview" in previewState ? previewState.preview : null;

  return (
    <div className="mt-6 border-t border-border pt-6">
      {identityKnown && existing ? (
        <div className="rounded-2xl border border-border p-4">
          <h2 className="text-lg font-semibold tracking-tight">Existing product warning</h2>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            {existing.title} is already stored as {existing.status}. A second product will not
            be created.
          </p>
          <Link
            href={`/admin/products/${existing.id}`}
            className="mt-3 inline-flex text-sm underline-offset-4 hover:underline"
          >
            Open admin record
          </Link>
        </div>
      ) : identityKnown ? (
        <p className="text-sm leading-6 text-muted-foreground">
          No stored product uses this identity yet.
        </p>
      ) : null}

      <p className="mt-4 text-sm leading-6 text-muted-foreground">{availability.message}</p>
      {availability.mockEnabled ? (
        <form action={previewAction} className="mt-4">
          <input type="hidden" name="url" value={url} />
          <input type="hidden" name="provider" value="mock" />
          <Button type="submit" disabled={previewPending} variant="outline" className="h-11 rounded-full px-5">
            {previewPending ? "Preparing preview" : "Preview with mock data"}
          </Button>
        </form>
      ) : null}
      {availability.liveReady && availability.providerSlug ? (
        <form action={previewAction} className="mt-4">
          <input type="hidden" name="url" value={url} />
          <input type="hidden" name="provider" value={availability.providerSlug} />
          <Button type="submit" disabled={previewPending} variant="outline" className="h-11 rounded-full px-5">
            {previewPending ? "Preparing preview" : "Preview with live provider"}
          </Button>
        </form>
      ) : null}

      {previewState && "error" in previewState ? (
        <p className="mt-4 text-sm text-muted-foreground" role="status">
          {previewState.error}
        </p>
      ) : null}

      {preview ? <ApprovalForm preview={preview} /> : null}
    </div>
  );
}

function ApprovalForm({ preview }: { preview: ImportPreviewData }) {
  const [saveState, saveAction, savePending] = useActionState<SaveState, FormData>(
    approveImport,
    null,
  );
  const blocked =
    preview.kind !== "mock" || Boolean(preview.existing && preview.existing.status !== "draft");

  return (
    <form action={saveAction} className="mt-6 rounded-2xl border border-border p-6">
      <p className="text-xs font-medium tracking-[0.16em] text-muted-foreground uppercase">
        Import preview
      </p>
      <h2 className="mt-3 text-2xl font-semibold tracking-tight">{preview.label}</h2>
      <p className="mt-3 text-sm leading-6 text-muted-foreground">
        {preview.kind === "mock"
          ? `Source: development mock provider. Retrieved ${preview.retrievedAt}. This is not a live listing.`
          : `Source: live provider. Retrieved ${preview.retrievedAt}. This is not mock data and cannot be saved yet.`}
      </p>
      <p className="mt-3 text-sm" role="status">
        Import status: {preview.jobId ? `Preview ${preview.jobId}` : preview.jobMessage}
      </p>
      {preview.lookupMessage ? (
        <p className="mt-3 text-sm text-muted-foreground">{preview.lookupMessage}</p>
      ) : null}
      {preview.existing && preview.existing.status !== "draft" ? (
        <p className="mt-3 text-sm text-muted-foreground">
          Existing product warning: this {preview.existing.status} record will not be changed.
        </p>
      ) : null}
      {preview.existing?.status === "draft" ? (
        <p className="mt-3 text-sm text-muted-foreground">
          Existing draft warning: saving updates that draft and does not create another product.
        </p>
      ) : null}

      <div className="mt-6 grid gap-4">
        <input type="hidden" name="providerKind" value={preview.kind} />
        <input type="hidden" name="sourceUrl" value={preview.canonicalUrl} />
        <input type="hidden" name="retrievedAt" value={preview.retrievedAt} />
        <input type="hidden" name="variantCount" value={preview.variants.length} />
        <Field label="Chinese title" name="rawTitleZh" defaultValue={preview.rawTitleZh} />
        <Field label="English title" name="translatedTitleEn" defaultValue={preview.translatedTitleEn} />
        <Field label="Price CNY" name="priceCny" defaultValue={preview.priceCny} />
        <label className="grid gap-2 text-sm" htmlFor="import-category">
          Category
          <select
            id="import-category"
            name="category"
            defaultValue={preview.category}
            className="h-11 rounded-full border border-border bg-background px-4"
          >
            <option value="">Choose a category</option>
            {categories.map((category) => (
              <option key={category.slug} value={category.slug}>
                {category.label}
              </option>
            ))}
          </select>
        </label>
        <Field label="Seller id" name="sellerExternalId" defaultValue={preview.sellerExternalId} />
        <Field label="Seller name" name="sellerName" defaultValue={preview.sellerName} />
        <Field label="Cover image URL" name="coverImageUrl" defaultValue="" />
        {preview.variants.map((variant, index) => (
          <div key={`${variant.skuIdentifier}-${index}`} className="grid gap-3 sm:grid-cols-2">
            <Field label="Size" name={`variantSize${index}`} defaultValue={variant.size} />
            <Field label="Color" name={`variantColor${index}`} defaultValue={variant.color} />
            <input type="hidden" name={`variantSku${index}`} value={variant.skuIdentifier} />
          </div>
        ))}
      </div>

      {saveState && !saveState.ok ? (
        <p className="mt-4 text-sm text-muted-foreground" role="status">
          {saveState.message}
        </p>
      ) : null}
      {saveState?.ok ? (
        <p className="mt-4 text-sm" role="status">
          Import status: saved as a draft ({saveState.action}). It was not published.{" "}
          <Link
            href={`/admin/products/${saveState.productId}`}
            className="underline-offset-4 hover:underline"
          >
            Open admin record
          </Link>
        </p>
      ) : null}

      <Button
        type="submit"
        disabled={savePending || blocked || Boolean(preview.lookupMessage)}
        className="mt-6 h-11 rounded-full px-5"
      >
        {savePending ? "Saving" : "Approve and save"}
      </Button>
    </form>
  );
}

function Field({
  label,
  name,
  defaultValue,
}: {
  label: string;
  name: string;
  defaultValue: string;
}) {
  return (
    <label className="grid gap-2 text-sm">
      {label}
      <Input name={name} defaultValue={defaultValue} className="h-11 rounded-full px-4" />
    </label>
  );
}
