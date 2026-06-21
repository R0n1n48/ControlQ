import { requireApiAdmin } from "@/lib/auth";
import { listUsers } from "@/lib/queries";

export async function GET() {
  const { response } = await requireApiAdmin();
  if (response) return response;

  return Response.json({ data: await listUsers() });
}
