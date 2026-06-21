import { requireApiAdmin } from "@/lib/auth";
import { getAppBundle, getSupabaseOrNull, insertAppAuditLog } from "@/lib/queries";

type Params = Promise<{ appId: string; variableId: string }>;

export async function POST(_: Request, { params }: { params: Params }) {
  const { context, response } = await requireApiAdmin();
  if (response) return response;

  const { appId, variableId } = await params;
  const supabase = await getSupabaseOrNull();

  if (!supabase) {
    const bundle = await getAppBundle(appId);
    const variable = bundle?.variables.find((item) => item.id === variableId);
    return Response.json({ value: variable?.value ?? "" });
  }

  const { data, error } = await supabase
    .from("app_variables")
    .select("id, app_id, key, value, is_secret")
    .eq("id", variableId)
    .eq("app_id", appId)
    .single();

  if (error) return Response.json({ error: error.message }, { status: 404 });

  await insertAppAuditLog({
    app_id: appId,
    admin_id: context!.admin.id,
    action: "reveal_variable",
    target_type: "app_variable",
    target_id: variableId,
    after: { key: data.key, is_secret: data.is_secret },
  });

  return Response.json({ value: data.value });
}
