import { z } from "zod";
import { requireApiAdmin } from "@/lib/auth";
import {
  getSupabaseOrNull,
  getUser,
  insertAccessAuditLog,
} from "@/lib/queries";
import { accessStatusSchema, userPayloadSchema } from "@/lib/validators";

type Params = Promise<{ userId: string }>;

const patchSchema = userPayloadSchema.partial().extend({
  access_status: accessStatusSchema.optional(),
});

export async function GET(_: Request, { params }: { params: Params }) {
  const { response } = await requireApiAdmin();
  if (response) return response;

  const { userId } = await params;
  const data = await getUser(userId);
  if (!data) return Response.json({ error: "User not found" }, { status: 404 });

  return Response.json({ data });
}

export async function PATCH(request: Request, { params }: { params: Params }) {
  const { context, response } = await requireApiAdmin();
  if (response) return response;

  const { userId } = await params;
  const payload = patchSchema.parse(await request.json());
  const supabase = await getSupabaseOrNull();

  if (!supabase) {
    const before = await getUser(userId);
    return Response.json({
      data: {
        ...before,
        ...payload,
        id: userId,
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
    .update(payload)
    .eq("id", userId)
    .select("*, managed_apps:app_id(id, app_key, name)")
    .single();

  if (error) return Response.json({ error: error.message }, { status: 400 });

  await insertAccessAuditLog({
    app_id: data.app_id,
    app_user_id: userId,
    admin_id: context!.admin.id,
    action: payload.access_status ? "change_access_status" : "update_user",
    before,
    after: data,
  });

  return Response.json({ data });
}

export async function DELETE(request: Request, { params }: { params: Params }) {
  const { context, response } = await requireApiAdmin();
  if (response) return response;

  const { userId } = await params;
  const { confirm } = z.object({ confirm: z.literal("DELETE") }).parse(await request.json());
  const supabase = await getSupabaseOrNull();

  if (!supabase || !confirm) return Response.json({ ok: true });

  const { data: before } = await supabase
    .from("app_users")
    .select("*")
    .eq("id", userId)
    .single();

  const { error } = await supabase.from("app_users").delete().eq("id", userId);
  if (error) return Response.json({ error: error.message }, { status: 400 });

  await insertAccessAuditLog({
    app_id: before.app_id,
    app_user_id: userId,
    admin_id: context!.admin.id,
    action: "delete_user",
    before,
    reason: "Confirmed destructive delete",
  });

  return Response.json({ ok: true });
}
