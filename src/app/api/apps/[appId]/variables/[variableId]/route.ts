import { requireApiAdmin } from "@/lib/auth";
import { getSupabaseOrNull, insertAppAuditLog } from "@/lib/queries";
import { variablePayloadSchema } from "@/lib/validators";

type Params = Promise<{ appId: string; variableId: string }>;

export async function PUT(request: Request, { params }: { params: Params }) {
  const { context, response } = await requireApiAdmin();
  if (response) return response;

  const { appId, variableId } = await params;
  const payload = variablePayloadSchema.parse(await request.json());
  const supabase = await getSupabaseOrNull();

  if (!supabase) {
    return Response.json({
      data: {
        id: variableId,
        app_id: appId,
        ...payload,
        updated_by: context!.admin.id,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    });
  }

  const { data: before } = await supabase
    .from("app_variables")
    .select("*")
    .eq("id", variableId)
    .eq("app_id", appId)
    .single();

  const { data, error } = await supabase
    .from("app_variables")
    .update({ ...payload, updated_by: context!.admin.id })
    .eq("id", variableId)
    .eq("app_id", appId)
    .select("*")
    .single();

  if (error) return Response.json({ error: error.message }, { status: 400 });

  await insertAppAuditLog({
    app_id: appId,
    admin_id: context!.admin.id,
    action: "update_variable",
    target_type: "app_variable",
    target_id: variableId,
    before,
    after: data,
  });

  return Response.json({ data });
}

export async function DELETE(_: Request, { params }: { params: Params }) {
  const { context, response } = await requireApiAdmin();
  if (response) return response;

  const { appId, variableId } = await params;
  const supabase = await getSupabaseOrNull();

  if (!supabase) return Response.json({ ok: true });

  const { data: before } = await supabase
    .from("app_variables")
    .select("*")
    .eq("id", variableId)
    .eq("app_id", appId)
    .single();

  const { error } = await supabase
    .from("app_variables")
    .delete()
    .eq("id", variableId)
    .eq("app_id", appId);

  if (error) return Response.json({ error: error.message }, { status: 400 });

  await insertAppAuditLog({
    app_id: appId,
    admin_id: context!.admin.id,
    action: "delete_variable",
    target_type: "app_variable",
    target_id: variableId,
    before,
  });

  return Response.json({ ok: true });
}
