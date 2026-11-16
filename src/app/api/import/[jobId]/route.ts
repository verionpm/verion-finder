import { connection } from "next/server";

import { readPublicImportJob } from "@/lib/import/request-public";

export async function GET(
  _request: Request,
  context: { params: Promise<{ jobId: string }> },
) {
  await connection();
  const { jobId } = await context.params;
  const result = await readPublicImportJob(jobId);
  if (!result.ok) {
    const status = result.code === "limit_reached" ? 429 : result.code === "not_found" ? 404 : 503;
    return Response.json(result, { status });
  }
  return Response.json(result);
}
