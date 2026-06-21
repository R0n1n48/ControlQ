insert into public.managed_apps (
  app_key,
  name,
  status,
  environment,
  public_url,
  supabase_url,
  stripe_mode
) values
  (
    'cricketq',
    'CricketQ',
    'active',
    'production',
    'https://cricketq.app',
    'https://your-cricketq-project.supabase.co',
    'test'
  ),
  (
    'athletiq',
    'AthletiQ',
    'active',
    'staging',
    'https://athletiq.app',
    'https://your-athletiq-project.supabase.co',
    'not configured'
  )
on conflict (app_key) do update set
  name = excluded.name,
  status = excluded.status,
  environment = excluded.environment,
  public_url = excluded.public_url,
  supabase_url = excluded.supabase_url,
  stripe_mode = excluded.stripe_mode;

with cricketq as (
  select id from public.managed_apps where app_key = 'cricketq'
)
insert into public.app_settings (app_id, key, value, category)
select id, 'plan_limits', '{
  "maxVideosPerReport": 6,
  "maxSecondsPerVideo": 10,
  "reportsPerPlayerPerMonth": 4,
  "uploadLimitMb": 250
}'::jsonb, 'Limits'
from cricketq
on conflict (app_id, key) do update set value = excluded.value, category = excluded.category;

with cricketq as (
  select id from public.managed_apps where app_key = 'cricketq'
)
insert into public.app_settings (app_id, key, value, category)
select id, 'feature_flags', '{
  "enablePayments": false,
  "enableAIReports": true,
  "enableVideoAnalysis": true,
  "enablePDFExport": true,
  "enableUserRegistration": true,
  "enableMaintenanceMode": false
}'::jsonb, 'Feature Flags'
from cricketq
on conflict (app_id, key) do update set value = excluded.value, category = excluded.category;

with cricketq as (
  select id from public.managed_apps where app_key = 'cricketq'
)
insert into public.app_settings (app_id, key, value, category)
select id, 'plans', '[
  {"key": "individual", "name": "Individual"},
  {"key": "starter", "name": "Starter"},
  {"key": "coach", "name": "Coach"},
  {"key": "academy", "name": "Academy"},
  {"key": "ultimate", "name": "Ultimate"}
]'::jsonb, 'Plans'
from cricketq
on conflict (app_id, key) do update set value = excluded.value, category = excluded.category;
