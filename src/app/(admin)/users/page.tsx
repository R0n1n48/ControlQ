import { UsersClient } from "@/components/users-client";
import { listApps, listUsers } from "@/lib/queries";

export default async function UsersPage() {
  const [users, apps] = await Promise.all([listUsers(), listApps()]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-950">Users</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Cross-app access, role, subscription, and support controls.
        </p>
      </div>
      <UsersClient users={users} apps={apps} />
    </div>
  );
}
