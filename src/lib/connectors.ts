import { createClient, type User } from "@supabase/supabase-js";
import { getSupabaseOrNull, insertAppAuditLog } from "@/lib/queries";
import type { AppEnvironment, ManagedApp } from "@/lib/types";

export type ExternalAppKey = "cricketq" | "athletiq";

export type ConnectorStatus = {
  appKey: ExternalAppKey;
  name: string;
  configured: boolean;
  ok: boolean;
  urlHost: string | null;
  authUserCount: number | null;
  error: string | null;
};

type ConnectorConfig = {
  appKey: ExternalAppKey;
  name: string;
  url: string | undefined;
  serviceRoleKey: string | undefined;
  publicUrl: string;
  environment: AppEnvironment;
};

const connectorConfigs: ConnectorConfig[] = [
  {
    appKey: "cricketq",
    name: "CricketQ",
    url: process.env.CRICKETQ_SUPABASE_URL,
    serviceRoleKey: process.env.CRICKETQ_SUPABASE_SERVICE_ROLE_KEY,
    publicUrl: process.env.CRICKETQ_PUBLIC_URL ?? "https://cricketq.app",
    environment: "production",
  },
  {
    appKey: "athletiq",
    name: "AthletiQ",
    url: process.env.ATHLETIQ_SUPABASE_URL,
    serviceRoleKey: process.env.ATHLETIQ_SUPABASE_SERVICE_ROLE_KEY,
    publicUrl: process.env.ATHLETIQ_PUBLIC_URL ?? "https://athletiq.app",
    environment: "production",
  },
];

export function getConnectorConfigs() {
  return connectorConfigs;
}

function findConnectorConfig(appKey: ExternalAppKey) {
  return connectorConfigs.find((config) => config.appKey === appKey) ?? null;
}

function getUrlHost(url: string | undefined) {
  if (!url) return null;

  try {
    return new URL(url).host;
  } catch {
    return null;
  }
}

function createExternalSupabase(config: ConnectorConfig) {
  if (!config.url || !config.serviceRoleKey) return null;

  return createClient(config.url, config.serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

export async function getConnectorStatuses(): Promise<ConnectorStatus[]> {
  return Promise.all(
    connectorConfigs.map(async (config) => {
      const client = createExternalSupabase(config);
      const baseStatus = {
        appKey: config.appKey,
        name: config.name,
        configured: Boolean(client),
        urlHost: getUrlHost(config.url),
      };

      if (!client) {
        return {
          ...baseStatus,
          ok: false,
          authUserCount: null,
          error: "Missing Supabase URL or service-role key",
        };
      }

      const { data, error } = await client.auth.admin.listUsers({
        page: 1,
        perPage: 1,
      });

      if (error) {
        return {
          ...baseStatus,
          ok: false,
          authUserCount: null,
          error: error.message,
        };
      }

      return {
        ...baseStatus,
        ok: true,
        authUserCount: data.total ?? data.users.length,
        error: null,
      };
    }),
  );
}

async function listExternalAuthUsers(config: ConnectorConfig) {
  const client = createExternalSupabase(config);
  if (!client) {
    throw new Error(`${config.name} connector is not configured.`);
  }

  const users: User[] = [];
  let page = 1;

  while (true) {
    const { data, error } = await client.auth.admin.listUsers({
      page,
      perPage: 1000,
    });

    if (error) throw new Error(error.message);

    users.push(...data.users);
    if (data.users.length < 1000) break;
    page += 1;
  }

  return users;
}

function metaString(
  metadata: Record<string, unknown> | undefined,
  keys: string[],
) {
  for (const key of keys) {
    const value = metadata?.[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }

  return null;
}

function accessStatusForUser(user: User) {
  if (user.banned_until) return "disabled";
  if (!user.email_confirmed_at && !user.phone_confirmed_at) return "pending";
  return "active";
}

async function ensureManagedApp(config: ConnectorConfig) {
  const controlq = await getSupabaseOrNull();
  if (!controlq) throw new Error("ControlQ Supabase is not configured.");

  const { data: existing, error: existingError } = await controlq
    .from("managed_apps")
    .select("*")
    .eq("app_key", config.appKey)
    .maybeSingle();

  if (existingError) throw new Error(existingError.message);
  if (existing) return existing as ManagedApp;

  const { data, error } = await controlq
    .from("managed_apps")
    .insert({
      app_key: config.appKey,
      name: config.name,
      status: "active",
      environment: config.environment,
      public_url: config.publicUrl,
      supabase_url: config.url ?? null,
      stripe_mode: "not configured",
    })
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return data as ManagedApp;
}

export async function syncExternalAuthUsers(input: {
  appKey: ExternalAppKey;
  adminId: string;
}) {
  const config = findConnectorConfig(input.appKey);
  if (!config) throw new Error(`Unknown connector: ${input.appKey}`);

  const controlq = await getSupabaseOrNull();
  if (!controlq) throw new Error("ControlQ Supabase is not configured.");

  const [app, externalUsers] = await Promise.all([
    ensureManagedApp(config),
    listExternalAuthUsers(config),
  ]);

  let inserted = 0;
  let updated = 0;
  let skipped = 0;

  for (const user of externalUsers) {
    if (!user.email) {
      skipped += 1;
      continue;
    }

    const userMetadata = user.user_metadata as Record<string, unknown> | undefined;
    const appMetadata = user.app_metadata as Record<string, unknown> | undefined;
    const payload = {
      app_id: app.id,
      external_user_id: user.id,
      first_name: metaString(userMetadata, ["first_name", "firstName", "given_name"]),
      last_name: metaString(userMetadata, ["last_name", "lastName", "family_name"]),
      email: user.email,
      phone_number: user.phone ?? metaString(userMetadata, ["phone", "phone_number"]),
      country: metaString(userMetadata, ["country"]),
      province_state: metaString(userMetadata, ["province_state", "province", "state"]),
      organisation_name: metaString(userMetadata, [
        "organisation_name",
        "organization_name",
        "organisation",
        "organization",
      ]),
      user_type: metaString(userMetadata, ["user_type", "userType", "type"]),
      app_role:
        metaString(appMetadata, ["role", "app_role"]) ??
        metaString(userMetadata, ["role", "app_role"]),
      access_status: accessStatusForUser(user),
    };

    const { data: existing, error: existingError } = await controlq
      .from("app_users")
      .select("id")
      .eq("app_id", app.id)
      .eq("external_user_id", user.id)
      .maybeSingle();

    if (existingError) throw new Error(existingError.message);

    if (existing) {
      const { error } = await controlq
        .from("app_users")
        .update(payload)
        .eq("id", existing.id);

      if (error) throw new Error(error.message);
      updated += 1;
    } else {
      const { error } = await controlq.from("app_users").insert({
        ...payload,
        plan_key: null,
        billing_cycle: null,
        manual_override: false,
      });

      if (error) throw new Error(error.message);
      inserted += 1;
    }
  }

  await insertAppAuditLog({
    app_id: app.id,
    admin_id: input.adminId,
    action: "sync_external_auth_users",
    target_type: "external_supabase_connector",
    target_id: app.id,
    after: {
      app_key: app.app_key,
      inserted,
      updated,
      skipped,
      external_user_count: externalUsers.length,
    },
  });

  return {
    app,
    inserted,
    updated,
    skipped,
    externalUserCount: externalUsers.length,
  };
}
