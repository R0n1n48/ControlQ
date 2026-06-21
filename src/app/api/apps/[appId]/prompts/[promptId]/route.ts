import { requireApiAdmin } from "@/lib/auth";
import { getSupabaseOrNull, insertAppAuditLog } from "@/lib/queries";
import { promptPayloadSchema } from "@/lib/validators";

type Params = Promise<{ appId: string; promptId: string }>;

export async function PUT(request: Request, { params }: { params: Params }) {
  const { context, response } = await requireApiAdmin();
  if (response) return response;

  const { appId, promptId } = await params;
  const payload = promptPayloadSchema.parse(await request.json());
  const supabase = await getSupabaseOrNull();

  if (!supabase) {
    return Response.json({
      data: {
        id: promptId,
        app_id: appId,
        ...payload,
        archived_at: null,
        updated_by: context!.admin.id,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    });
  }

  const { data: before } = await supabase
    .from("app_prompts")
    .select("*")
    .eq("id", promptId)
    .eq("app_id", appId)
    .single();

  if (payload.is_active) {
    await supabase
      .from("app_prompts")
      .update({ is_active: false })
      .eq("app_id", appId)
      .eq("prompt_key", payload.prompt_key)
      .eq("category", payload.category)
      .is("archived_at", null)
      .neq("id", promptId);
  }

  const { data, error } = await supabase
    .from("app_prompts")
    .update({ ...payload, updated_by: context!.admin.id })
    .eq("id", promptId)
    .eq("app_id", appId)
    .select("*")
    .single();

  if (error) return Response.json({ error: error.message }, { status: 400 });

  await insertAppAuditLog({
    app_id: appId,
    admin_id: context!.admin.id,
    action: "update_prompt",
    target_type: "app_prompt",
    target_id: promptId,
    before,
    after: data,
  });

  return Response.json({ data });
}
