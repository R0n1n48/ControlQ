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
const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!url || !key) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or Supabase key in .env.local.");
  process.exit(1);
}

const supabase = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const { data, error } = await supabase
  .from("managed_apps")
  .select("id, app_key, name, status, environment")
  .order("name");

if (error) {
  console.error("Supabase connected, but ControlQ schema is not ready.");
  console.error(`${error.code ?? "UNKNOWN"}: ${error.message}`);
  process.exit(2);
}

console.log(`ControlQ schema ready. Managed apps found: ${data.length}`);
for (const app of data) {
  console.log(`- ${app.name} (${app.app_key}) ${app.environment}/${app.status}`);
}
