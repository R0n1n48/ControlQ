import { z } from "zod";
import { requireApiAdmin } from "@/lib/auth";
import { getSupabaseOrNull, getUser, insertAccessAuditLog } from "@/lib/queries";

type Params = Promise<{ userId: string }>;

export async function POST(request: Request, { params }: { params: Params }) {
  const { context, response } = await requireApiAdmin();
  if (response) return response;

  const { reason } = z
    .object({ reason: z.string().max(500).nullable().optional() })
    .parse(await request.json());
  const { userId } = await params;
  const supabase = await getSupabaseOrNull();

  if (!supabase) {
    const before = await getUser(userId);
    return Response.json({
      data: {
        ...before,
        access_status: "disabled",
        override_reason: reason ?? null,
        updated_at: new Date().toISOString(),
      },
    });
  }

  const { data: before } = await supabase
    .from("app_users")
    .select("*")
    .eq("id", userId)
    .single();

  const { data, error } = await supabase
    .from("app_users")
    .update({ access_status: "disabled", override_reason: reason ?? null })
    .eq("id", userId)
    .select("*, managed_apps:app_id(id, app_key, name)")
    .single();

  if (error) return Response.json({ error: error.message }, { status: 400 });

  await insertAccessAuditLog({
    app_id: data.app_id,
    app_user_id: userId,
    admin_id: context!.admin.id,
    action: "disable_access",
    before,
    after: data,
    reason,
  });

  return Response.json({ data });
}
