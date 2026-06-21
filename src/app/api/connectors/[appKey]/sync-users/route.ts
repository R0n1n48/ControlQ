import { z } from "zod";
import { requireApiAdmin } from "@/lib/auth";
import { syncExternalAuthUsers, type ExternalAppKey } from "@/lib/connectors";

type Params = Promise<{ appKey: string }>;

const appKeySchema = z.enum(["cricketq", "athletiq"]);

export async function POST(_: Request, { params }: { params: Params }) {
  const { context, response } = await requireApiAdmin();
  if (response) return response;

  const { appKey } = await params;
  const parsedAppKey = appKeySchema.parse(appKey) as ExternalAppKey;

  try {
    const data = await syncExternalAuthUsers({
      appKey: parsedAppKey,
      adminId: context!.admin.id,
    });

    return Response.json({ data });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Connector sync failed" },
      { status: 400 },
    );
  }
}
