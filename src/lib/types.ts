export type AdminRole = "owner" | "admin" | "support";
export type AppStatus = "active" | "maintenance" | "disabled";
export type AppEnvironment = "production" | "staging" | "local";
export type StripeMode = "test" | "live" | "not configured";
export type AccessStatus =
  | "active"
  | "suspended"
  | "disabled"
  | "pending"
  | "trial"
  | "past_due";

export type ControlQAdmin = {
  id: string;
  email: string;
  role: AdminRole;
  created_at: string;
  updated_at: string;
};

export type ManagedApp = {
  id: string;
  app_key: string;
  name: string;
  status: AppStatus;
  environment: AppEnvironment;
  public_url: string | null;
  supabase_url: string | null;
  stripe_mode: StripeMode;
  created_at: string;
  updated_at: string;
};

export type AppVariable = {
  id: string;
  app_id: string;
  key: string;
  value: string;
  is_secret: boolean;
  category: string;
  environment: AppEnvironment;
  description: string | null;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
};

export type AppPrompt = {
  id: string;
  app_id: string;
  prompt_key: string;
  name: string;
  category: string;
  provider: string;
  model: string;
  system_prompt: string;
  user_prompt_template: string;
  json_schema: unknown;
  version: number;
  is_active: boolean;
  archived_at: string | null;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
};

export type AppSetting = {
  id: string;
  app_id: string;
  key: string;
  value: unknown;
  category: string;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
};

export type AppUser = {
  id: string;
  app_id: string;
  external_user_id: string | null;
  first_name: string | null;
  last_name: string | null;
  email: string;
  phone_number: string | null;
  country: string | null;
  province_state: string | null;
  organisation_name: string | null;
  user_type: string | null;
  app_role: string | null;
  access_status: AccessStatus;
  plan_key: string | null;
  billing_cycle: string | null;
  manual_override: boolean;
  override_reason: string | null;
  override_expires_at: string | null;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  managed_apps?: Pick<ManagedApp, "id" | "app_key" | "name"> | null;
};

export type AccessAuditLog = {
  id: string;
  app_id: string | null;
  app_user_id: string | null;
  admin_id: string | null;
  action: string;
  before: unknown;
  after: unknown;
  reason: string | null;
  created_at: string;
  managed_apps?: Pick<ManagedApp, "name" | "app_key"> | null;
  app_users?: Pick<AppUser, "email" | "first_name" | "last_name"> | null;
};

export type AppAuditLog = {
  id: string;
  app_id: string | null;
  admin_id: string | null;
  action: string;
  target_type: string;
  target_id: string | null;
  before: unknown;
  after: unknown;
  created_at: string;
  managed_apps?: Pick<ManagedApp, "name" | "app_key"> | null;
};

export type AppBundle = {
  app: ManagedApp;
  variables: AppVariable[];
  prompts: AppPrompt[];
  settings: AppSetting[];
};

export type DashboardStats = {
  totalApps: number;
  activeUsers: number;
  suspendedUsers: number;
  promptsNeedingReview: number;
  recentActions: Array<AppAuditLog | AccessAuditLog>;
};
