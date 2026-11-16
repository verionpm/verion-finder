import { isAdminAppMetadata } from "@/lib/admin/role";
import { createClient } from "@/lib/supabase/server";

export type AdminAccess =
  | { status: "admin"; email: string | null }
  | { status: "anonymous" }
  | { status: "forbidden" };

export async function getAdminAccess(): Promise<AdminAccess> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();

  if (error || !data?.claims) {
    return { status: "anonymous" };
  }

  if (!isAdminAppMetadata(data.claims.app_metadata)) {
    return { status: "forbidden" };
  }

  const email = data.claims.email;
  return {
    status: "admin",
    email: typeof email === "string" ? email : null,
  };
}
