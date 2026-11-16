export type ExistingImportRecord = {
  status: string;
};

export type ImportPlan =
  | { action: "insert" }
  | { action: "update_draft" }
  | { action: "reject"; message: string };

export function planApprovedImport(existing: ExistingImportRecord | null): ImportPlan {
  if (!existing) {
    return { action: "insert" };
  }

  if (existing.status === "draft") {
    return { action: "update_draft" };
  }

  return {
    action: "reject",
    message: "This product already exists and was not changed.",
  };
}

export function assertMockApproval(kind: string) {
  if (kind !== "mock") {
    return {
      ok: false as const,
      message: "Only labeled mock development data can be saved. Live data was not stored.",
    };
  }

  return { ok: true as const };
}

export function assertAdmin(status: "admin" | "anonymous" | "forbidden") {
  if (status !== "admin") {
    return {
      ok: false as const,
      message: "Administrator privileges are required.",
    };
  }

  return { ok: true as const };
}

export function publicImportError(message: string) {
  if (/api[_-]?key|service_role|sb_secret|sb_publishable|bearer\s+/i.test(message)) {
    return "The import could not be saved.";
  }

  if (/save_approved_import|schema cache|does not exist|import_jobs|provider_sources/i.test(message)) {
    return "Import storage is not ready. Run the import migration in the Supabase SQL editor.";
  }

  return message.slice(0, 300);
}
