import { connection } from "next/server";

import { requestPublicImport } from "@/lib/import/request-public";
import { publicImportMessage } from "@/lib/import/status-copy";

export async function POST(request: Request) {
  await connection();
  const body = await request.json().catch(() => null);
  const url = body && typeof body === "object" && "url" in body ? String(body.url ?? "") : "";
  const result = await requestPublicImport(url);

  if (!result.ok) {
    const message = publicImportMessage(result);
    const status = result.code === "limit_reached" ? 429 : result.code === "persistence_failed" ? 503 : 400;
    return Response.json({ ok: false, code: result.code, title: message.title, message: message.body }, { status });
  }

  if (result.outcome === "existing_product") {
    return Response.json({ ok: true, outcome: result.outcome, productId: result.productId });
  }

  return Response.json({
    ok: true,
    outcome: result.outcome,
    jobId: result.jobId,
    status: result.status,
  });
}
