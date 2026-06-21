import { requireApiAdmin } from "@/lib/auth";
import { getConnectorStatuses } from "@/lib/connectors";

export async function GET() {
  const { response } = await requireApiAdmin();
  if (response) return response;

  return Response.json({ data: await getConnectorStatuses() });
}
