create extension if not exists "pgcrypto";

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table if not exists public.controlq_admins (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  role text not null check (role in ('owner', 'admin', 'support')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.managed_apps (
  id uuid primary key default gen_random_uuid(),
  app_key text not null unique,
  name text not null,
  status text not null default 'active' check (status in ('active', 'maintenance', 'disabled')),
  environment text not null default 'production' check (environment in ('production', 'staging', 'local')),
  public_url text,
  supabase_url text,
  stripe_mode text not null default 'not configured' check (stripe_mode in ('test', 'live', 'not configured')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.app_variables (
  id uuid primary key default gen_random_uuid(),
  app_id uuid not null references public.managed_apps(id) on delete cascade,
  key text not null,
  value text not null,
  is_secret boolean not null default true,
  category text not null,
  environment text not null default 'production' check (environment in ('production', 'staging', 'local')),
  description text,
  updated_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(app_id, key, environment)
);

create table if not exists public.app_prompts (
  id uuid primary key default gen_random_uuid(),
  app_id uuid not null references public.managed_apps(id) on delete cascade,
  prompt_key text not null,
  name text not null,
  category text not null,
  provider text not null,
  model text not null,
  system_prompt text not null,
  user_prompt_template text not null,
  json_schema jsonb not null default '{}'::jsonb,
  version int not null default 1,
  is_active boolean not null default false,
  archived_at timestamptz,
  updated_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists app_prompts_one_active_idx
on public.app_prompts(app_id, prompt_key, category)
where is_active is true and archived_at is null;

create table if not exists public.app_settings (
  id uuid primary key default gen_random_uuid(),
  app_id uuid not null references public.managed_apps(id) on delete cascade,
  key text not null,
  value jsonb not null default '{}'::jsonb,
  category text not null,
  updated_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(app_id, key)
);

create table if not exists public.app_users (
  id uuid primary key default gen_random_uuid(),
  app_id uuid not null references public.managed_apps(id) on delete cascade,
  external_user_id uuid,
  first_name text,
  last_name text,
  email text not null,
  phone_number text,
  country text,
  province_state text,
  organisation_name text,
  user_type text,
  app_role text,
  access_status text not null default 'pending' check (access_status in ('active', 'suspended', 'disabled', 'pending', 'trial', 'past_due')),
  plan_key text,
  billing_cycle text,
  manual_override boolean not null default false,
  override_reason text,
  override_expires_at timestamptz,
  stripe_customer_id text,
  stripe_subscription_id text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists app_users_email_idx on public.app_users(email);
create index if not exists app_users_app_status_idx on public.app_users(app_id, access_status);

create table if not exists public.access_audit_logs (
  id uuid primary key default gen_random_uuid(),
  app_id uuid references public.managed_apps(id) on delete set null,
  app_user_id uuid references public.app_users(id) on delete set null,
  admin_id uuid references auth.users(id) on delete set null,
  action text not null,
  before jsonb,
  after jsonb,
  reason text,
  created_at timestamptz not null default now()
);

create table if not exists public.app_audit_logs (
  id uuid primary key default gen_random_uuid(),
  app_id uuid references public.managed_apps(id) on delete set null,
  admin_id uuid references auth.users(id) on delete set null,
  action text not null,
  target_type text not null,
  target_id uuid,
  before jsonb,
  after jsonb,
  created_at timestamptz not null default now()
);

create trigger controlq_admins_updated_at
before update on public.controlq_admins
for each row execute function public.set_updated_at();

create trigger managed_apps_updated_at
before update on public.managed_apps
for each row execute function public.set_updated_at();

create trigger app_variables_updated_at
before update on public.app_variables
for each row execute function public.set_updated_at();

create trigger app_prompts_updated_at
before update on public.app_prompts
for each row execute function public.set_updated_at();

create trigger app_settings_updated_at
before update on public.app_settings
for each row execute function public.set_updated_at();

create trigger app_users_updated_at
before update on public.app_users
for each row execute function public.set_updated_at();

create or replace function public.is_controlq_admin(required_roles text[] default null)
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.controlq_admins admin
    where admin.id = auth.uid()
      and (required_roles is null or admin.role = any(required_roles))
  );
$$;

alter table public.controlq_admins enable row level security;
alter table public.managed_apps enable row level security;
alter table public.app_variables enable row level security;
alter table public.app_prompts enable row level security;
alter table public.app_settings enable row level security;
alter table public.app_users enable row level security;
alter table public.access_audit_logs enable row level security;
alter table public.app_audit_logs enable row level security;

create policy "controlq admins can read their role"
on public.controlq_admins for select
using (id = auth.uid() or public.is_controlq_admin(array['owner', 'admin']));

create policy "owners manage admins"
on public.controlq_admins for all
using (public.is_controlq_admin(array['owner']))
with check (public.is_controlq_admin(array['owner']));

create policy "controlq admins read managed apps"
on public.managed_apps for select
using (public.is_controlq_admin());

create policy "owners and admins manage apps"
on public.managed_apps for all
using (public.is_controlq_admin(array['owner', 'admin']))
with check (public.is_controlq_admin(array['owner', 'admin']));

create policy "controlq admins read variables"
on public.app_variables for select
using (public.is_controlq_admin());

create policy "owners and admins manage variables"
on public.app_variables for all
using (public.is_controlq_admin(array['owner', 'admin']))
with check (public.is_controlq_admin(array['owner', 'admin']));

create policy "controlq admins read prompts"
on public.app_prompts for select
using (public.is_controlq_admin());

create policy "owners and admins manage prompts"
on public.app_prompts for all
using (public.is_controlq_admin(array['owner', 'admin']))
with check (public.is_controlq_admin(array['owner', 'admin']));

create policy "controlq admins read settings"
on public.app_settings for select
using (public.is_controlq_admin());

create policy "owners and admins manage settings"
on public.app_settings for all
using (public.is_controlq_admin(array['owner', 'admin']))
with check (public.is_controlq_admin(array['owner', 'admin']));

create policy "controlq admins read users"
on public.app_users for select
using (public.is_controlq_admin());

create policy "controlq admins manage users"
on public.app_users for all
using (public.is_controlq_admin())
with check (public.is_controlq_admin());

create policy "controlq admins read access audit logs"
on public.access_audit_logs for select
using (public.is_controlq_admin());

create policy "controlq admins insert access audit logs"
on public.access_audit_logs for insert
with check (public.is_controlq_admin());

create policy "controlq admins read app audit logs"
on public.app_audit_logs for select
using (public.is_controlq_admin());

create policy "controlq admins insert app audit logs"
on public.app_audit_logs for insert
with check (public.is_controlq_admin());
