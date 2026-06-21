import { redirect } from "next/navigation";
import { createSupabaseServerClient, hasSupabaseEnv } from "@/lib/supabase/server";
import type { ControlQAdmin } from "@/lib/types";

export type AdminContext = {
  admin: ControlQAdmin;
  demoMode: boolean;
};

const demoAdmin: ControlQAdmin = {
  id: "00000000-0000-4000-8000-000000000000",
  email: "demo-admin@controlq.local",
  role: "owner",
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};

export async function getAdminContext(): Promise<AdminContext | null> {
  if (!hasSupabaseEnv()) {
    return { admin: demoAdmin, demoMode: true };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data, error } = await supabase
    .from("controlq_admins")
    .select("*")
    .eq("id", user.id)
    .maybeSingle<ControlQAdmin>();

  if (error || !data) return null;

  return { admin: data, demoMode: false };
}

export async function requireAdmin() {
  const context = await getAdminContext();
  if (!context) redirect("/login");
  return context;
}

export async function requireApiAdmin() {
  const context = await getAdminContext();
  if (!context) {
    return {
      context: null,
      response: Response.json({ error: "Admin access required" }, { status: 403 }),
    };
  }

  return { context, response: null };
}
