import { requireApiAdmin } from "@/lib/auth";
import { listAuditLogs } from "@/lib/queries";
import { auditQuerySchema } from "@/lib/validators";

export async function GET(request: Request) {
  const { response } = await requireApiAdmin();
  if (response) return response;

  const url = new URL(request.url);
  const query = auditQuerySchema.parse({
    type: url.searchParams.get("type") ?? "all",
    limit: url.searchParams.get("limit") ?? "50",
  });

  return Response.json({ data: await listAuditLogs(query.limit) });
}
