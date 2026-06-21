import { requireApiAdmin } from "@/lib/auth";
import { getAppBundle } from "@/lib/queries";

type Params = Promise<{ appId: string }>;

export async function GET(_: Request, { params }: { params: Params }) {
  const { response } = await requireApiAdmin();
  if (response) return response;

  const { appId } = await params;
  const data = await getAppBundle(appId);
  if (!data) return Response.json({ error: "App not found" }, { status: 404 });

  return Response.json({ data });
}
