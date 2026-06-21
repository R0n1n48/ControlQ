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

const email = process.argv[2] ?? process.env.CONTROLQ_ADMIN_EMAIL;
const role = process.argv[3] ?? process.env.CONTROLQ_ADMIN_ROLE ?? "owner";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!email) {
  console.error("Usage: npm run supabase:bootstrap-admin -- admin@example.com [owner|admin|support]");
  process.exit(1);
}

if (!["owner", "admin", "support"].includes(role)) {
  console.error("Role must be one of: owner, admin, support.");
  process.exit(1);
}

if (!url || !key) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.");
  process.exit(1);
}

const supabase = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
});

let page = 1;
let authUser = null;

while (!authUser) {
  const { data, error } = await supabase.auth.admin.listUsers({
    page,
    perPage: 1000,
  });

  if (error) {
    console.error(`Could not list auth users: ${error.message}`);
    process.exit(2);
  }

  authUser = data.users.find((user) => user.email?.toLowerCase() === email.toLowerCase());

  if (authUser || data.users.length < 1000) break;
  page += 1;
}

if (!authUser) {
  console.error(`No Supabase Auth user found for ${email}. Create the auth user first.`);
  process.exit(3);
}

const { error } = await supabase.from("controlq_admins").upsert({
  id: authUser.id,
  email,
  role,
});

if (error) {
  console.error(`Could not upsert controlq_admins: ${error.message}`);
  process.exit(4);
}

console.log(`ControlQ admin ready: ${email} (${role})`);
