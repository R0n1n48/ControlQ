import {
  createSupabaseServerClient,
  createSupabaseServiceClient,
  hasSupabaseEnv,
  hasSupabaseServiceEnv,
} from "@/lib/supabase/server";
import {
  demoApps,
  demoAuditLogs,
  demoPrompts,
  demoSettings,
  demoUsers,
  demoVariables,
} from "@/lib/demo-data";
import type {
  AccessAuditLog,
  AppAuditLog,
  AppBundle,
  AppPrompt,
  AppSetting,
  AppUser,
  DashboardStats,
  ManagedApp,
} from "@/lib/types";

export async function getSupabaseOrNull() {
  if (!hasSupabaseEnv()) return null;
  if (hasSupabaseServiceEnv()) return createSupabaseServiceClient();
  return createSupabaseServerClient();
}

export async function listApps(): Promise<ManagedApp[]> {
  const supabase = await getSupabaseOrNull();
  if (!supabase) return demoApps;

  const { data, error } = await supabase
    .from("managed_apps")
    .select("*")
    .order("name");

  if (error) throw error;
  return (data ?? []) as ManagedApp[];
}

export async function getAppBundle(appIdOrKey: string): Promise<AppBundle | null> {
  const supabase = await getSupabaseOrNull();

  if (!supabase) {
    const app =
      demoApps.find((item) => item.id === appIdOrKey || item.app_key === appIdOrKey) ??
      null;
    if (!app) return null;

    return {
      app,
      variables: demoVariables.filter((item) => item.app_id === app.id),
      prompts: demoPrompts.filter((item) => item.app_id === app.id),
      settings: demoSettings.filter((item) => item.app_id === app.id),
    };
  }

  const { data: app, error: appError } = await supabase
    .from("managed_apps")
    .select("*")
    .or(`id.eq.${appIdOrKey},app_key.eq.${appIdOrKey}`)
    .maybeSingle();

  if (appError) throw appError;
  if (!app) return null;

  const [{ data: variables }, { data: prompts }, { data: settings }] =
    await Promise.all([
      supabase
        .from("app_variables")
        .select("*")
        .eq("app_id", app.id)
        .order("category")
        .order("key"),
      supabase
        .from("app_prompts")
        .select("*")
        .eq("app_id", app.id)
        .is("archived_at", null)
        .order("prompt_key"),
      supabase
        .from("app_settings")
        .select("*")
        .eq("app_id", app.id)
        .order("category"),
    ]);

  return {
    app: app as ManagedApp,
    variables: (variables ?? []) as AppBundle["variables"],
    prompts: (prompts ?? []) as AppPrompt[],
    settings: (settings ?? []) as AppSetting[],
  };
}

export async function listUsers(): Promise<AppUser[]> {
  const supabase = await getSupabaseOrNull();
  if (!supabase) return demoUsers;

  const { data, error } = await supabase
    .from("app_users")
    .select(
      "*, managed_apps:app_id(id, app_key, name)",
    )
    .order("created_at", { ascending: false });

  if (error) throw error;
  return (data ?? []) as AppUser[];
}

export async function getUser(userId: string): Promise<AppUser | null> {
  const supabase = await getSupabaseOrNull();
  if (!supabase) return demoUsers.find((item) => item.id === userId) ?? null;

  const { data, error } = await supabase
    .from("app_users")
    .select("*, managed_apps:app_id(id, app_key, name)")
    .eq("id", userId)
    .maybeSingle();

  if (error) throw error;
  return (data ?? null) as AppUser | null;
}

export async function listAuditLogs(limit = 50) {
  const supabase = await getSupabaseOrNull();
  if (!supabase) return demoAuditLogs.slice(0, limit);

  const [{ data: appLogs }, { data: accessLogs }] = await Promise.all([
    supabase
      .from("app_audit_logs")
      .select("*, managed_apps:app_id(name, app_key)")
      .order("created_at", { ascending: false })
      .limit(limit),
    supabase
      .from("access_audit_logs")
      .select(
        "*, managed_apps:app_id(name, app_key), app_users:app_user_id(email, first_name, last_name)",
      )
      .order("created_at", { ascending: false })
      .limit(limit),
  ]);

  return [...((appLogs ?? []) as AppAuditLog[]), ...((accessLogs ?? []) as AccessAuditLog[])]
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, limit);
}

export async function getDashboardStats(): Promise<DashboardStats> {
  const [apps, users, auditLogs] = await Promise.all([
    listApps(),
    listUsers(),
    listAuditLogs(5),
  ]);

  const supabase = await getSupabaseOrNull();
  let promptsNeedingReview = demoPrompts.filter((prompt) => !prompt.is_active).length;

  if (supabase) {
    const { count } = await supabase
      .from("app_prompts")
      .select("id", { count: "exact", head: true })
      .eq("is_active", false)
      .is("archived_at", null);
    promptsNeedingReview = count ?? 0;
  }

  return {
    totalApps: apps.length,
    activeUsers: users.filter((user) => user.access_status === "active").length,
    suspendedUsers: users.filter((user) =>
      ["suspended", "disabled", "past_due"].includes(user.access_status),
    ).length,
    promptsNeedingReview,
    recentActions: auditLogs,
  };
}

export async function insertAppAuditLog(input: {
  app_id: string;
  admin_id: string;
  action: string;
  target_type: string;
  target_id?: string | null;
  before?: unknown;
  after?: unknown;
}) {
  const supabase = await getSupabaseOrNull();
  if (!supabase) return;

  await supabase.from("app_audit_logs").insert({
    app_id: input.app_id,
    admin_id: input.admin_id,
    action: input.action,
    target_type: input.target_type,
    target_id: input.target_id ?? null,
    before: input.before ?? null,
    after: input.after ?? null,
  });
}

export async function insertAccessAuditLog(input: {
  app_id: string;
  app_user_id: string;
  admin_id: string;
  action: string;
  before?: unknown;
  after?: unknown;
  reason?: string | null;
}) {
  const supabase = await getSupabaseOrNull();
  if (!supabase) return;

  await supabase.from("access_audit_logs").insert({
    app_id: input.app_id,
    app_user_id: input.app_user_id,
    admin_id: input.admin_id,
    action: input.action,
    before: input.before ?? null,
    after: input.after ?? null,
    reason: input.reason ?? null,
  });
}
