export function isAdminAppMetadata(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }

  return (value as { role?: unknown }).role === "admin";
}
