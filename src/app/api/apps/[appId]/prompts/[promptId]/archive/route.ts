import { requireApiAdmin } from "@/lib/auth";
import { getSupabaseOrNull, insertAppAuditLog } from "@/lib/queries";

type Params = Promise<{ appId: string; promptId: string }>;

export async function POST(_: Request, { params }: { params: Params }) {
  const { context, response } = await requireApiAdmin();
  if (response) return response;

  const { appId, promptId } = await params;
  const supabase = await getSupabaseOrNull();

  if (!supabase) return Response.json({ ok: true });

  const { data: before } = await supabase
    .from("app_prompts")
    .select("*")
    .eq("id", promptId)
    .eq("app_id", appId)
    .single();

  const { data, error } = await supabase
    .from("app_prompts")
    .update({
      archived_at: new Date().toISOString(),
      is_active: false,
      updated_by: context!.admin.id,
    })
    .eq("id", promptId)
    .eq("app_id", appId)
    .select("*")
    .single();

  if (error) return Response.json({ error: error.message }, { status: 400 });

  await insertAppAuditLog({
    app_id: appId,
    admin_id: context!.admin.id,
    action: "archive_prompt",
    target_type: "app_prompt",
    target_id: promptId,
    before,
    after: data,
  });

  return Response.json({ data });
}
