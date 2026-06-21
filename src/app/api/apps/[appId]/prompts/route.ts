import { requireApiAdmin } from "@/lib/auth";
import { getSupabaseOrNull, insertAppAuditLog } from "@/lib/queries";
import { promptPayloadSchema } from "@/lib/validators";

type Params = Promise<{ appId: string }>;

export async function POST(request: Request, { params }: { params: Params }) {
  const { context, response } = await requireApiAdmin();
  if (response) return response;

  const { appId } = await params;
  const payload = promptPayloadSchema.parse(await request.json());
  const supabase = await getSupabaseOrNull();

  if (!supabase) {
    return Response.json({
      data: {
        id: crypto.randomUUID(),
        app_id: appId,
        ...payload,
        archived_at: null,
        updated_by: context!.admin.id,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    });
  }

  if (payload.is_active) {
    await supabase
      .from("app_prompts")
      .update({ is_active: false })
      .eq("app_id", appId)
      .eq("prompt_key", payload.prompt_key)
      .eq("category", payload.category)
      .is("archived_at", null);
  }

  const { data, error } = await supabase
    .from("app_prompts")
    .insert({ app_id: appId, ...payload, updated_by: context!.admin.id })
    .select("*")
    .single();

  if (error) return Response.json({ error: error.message }, { status: 400 });

  await insertAppAuditLog({
    app_id: appId,
    admin_id: context!.admin.id,
    action: "create_prompt",
    target_type: "app_prompt",
    target_id: data.id,
    after: data,
  });

  return Response.json({ data });
}
