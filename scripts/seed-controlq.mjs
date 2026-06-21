import { readFileSync, existsSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

function loadEnv() {
  if (!existsSync(".env.local")) return;

  for (const line of readFileSync(".env.local", "utf8").split(/\r?\n/)) {
    if (!line.trim() || line.trim().startsWith("#") || !line.includes("=")) continue;
    const [key, ...rest] = line.split("=");
    process.env[key.trim()] ??= rest.join("=").trim();
  }
}

loadEnv();

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !key) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.");
  process.exit(1);
}

const supabase = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const { error: appError } = await supabase.from("managed_apps").upsert(
  [
    {
      app_key: "cricketq",
      name: "CricketQ",
      status: "active",
      environment: "production",
      public_url: "https://cricketq.app",
      supabase_url: "https://your-cricketq-project.supabase.co",
      stripe_mode: "test",
    },
    {
      app_key: "athletiq",
      name: "AthletiQ",
      status: "active",
      environment: "staging",
      public_url: "https://athletiq.app",
      supabase_url: "https://your-athletiq-project.supabase.co",
      stripe_mode: "not configured",
    },
  ],
  { onConflict: "app_key" },
);

if (appError) {
  console.error(`Could not seed managed_apps: ${appError.message}`);
  process.exit(2);
}

const { data: cricketq, error: cricketqError } = await supabase
  .from("managed_apps")
  .select("id")
  .eq("app_key", "cricketq")
  .single();

if (cricketqError) {
  console.error(`Could not load CricketQ app id: ${cricketqError.message}`);
  process.exit(3);
}

const settings = [
  {
    app_id: cricketq.id,
    key: "plan_limits",
    value: {
      maxVideosPerReport: 6,
      maxSecondsPerVideo: 10,
      reportsPerPlayerPerMonth: 4,
      uploadLimitMb: 250,
    },
    category: "Limits",
  },
  {
    app_id: cricketq.id,
    key: "feature_flags",
    value: {
      enablePayments: false,
      enableAIReports: true,
      enableVideoAnalysis: true,
      enablePDFExport: true,
      enableUserRegistration: true,
      enableMaintenanceMode: false,
    },
    category: "Feature Flags",
  },
  {
    app_id: cricketq.id,
    key: "plans",
    value: [
      { key: "individual", name: "Individual" },
      { key: "starter", name: "Starter" },
      { key: "coach", name: "Coach" },
      { key: "academy", name: "Academy" },
      { key: "ultimate", name: "Ultimate" },
    ],
    category: "Plans",
  },
];

const { error: settingsError } = await supabase
  .from("app_settings")
  .upsert(settings, { onConflict: "app_id,key" });

if (settingsError) {
  console.error(`Could not seed app_settings: ${settingsError.message}`);
  process.exit(4);
}

console.log("Seeded ControlQ managed apps and CricketQ settings.");
