import Link from "next/link";
import { ArrowRight, Search } from "lucide-react";
import { EmptyState, Panel } from "@/components/panel";
import { StatusBadge } from "@/components/status-badge";
import { listApps } from "@/lib/queries";
import { formatDate } from "@/lib/utils";

export default async function AppsPage() {
  const apps = await listApps();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-950">Apps</h1>
          <p className="mt-1 text-sm text-zinc-500">
            Managed SaaS applications and integration metadata.
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-zinc-400" />
          <input
            className="h-10 w-full rounded-md border border-zinc-300 bg-white pl-9 pr-3 text-sm"
            placeholder="Search apps"
          />
        </div>
      </div>

      <Panel title="Managed Apps">
        {apps.length === 0 ? (
          <EmptyState
            title="No apps configured"
            detail="Seed CricketQ and AthletiQ to begin managing app settings."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-zinc-200 text-sm">
              <thead className="bg-zinc-50 text-left text-xs uppercase text-zinc-500">
                <tr>
                  <th className="px-4 py-3 font-medium">App</th>
                  <th className="px-4 py-3 font-medium">Key</th>
                  <th className="px-4 py-3 font-medium">Environment</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Public URL</th>
                  <th className="px-4 py-3 font-medium">Supabase</th>
                  <th className="px-4 py-3 font-medium">Stripe</th>
                  <th className="px-4 py-3 font-medium">Updated</th>
                  <th className="px-4 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 bg-white">
                {apps.map((app) => (
                  <tr key={app.id} className="hover:bg-zinc-50">
                    <td className="whitespace-nowrap px-4 py-3 font-medium text-zinc-950">
                      {app.name}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs">
                      {app.app_key}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <StatusBadge value={app.environment} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <StatusBadge value={app.status} />
                    </td>
                    <td className="max-w-56 truncate px-4 py-3 text-zinc-600">
                      {app.public_url ?? "Not set"}
                    </td>
                    <td className="max-w-56 truncate px-4 py-3 text-zinc-600">
                      {app.supabase_url ?? "Not set"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <StatusBadge value={app.stripe_mode} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-zinc-500">
                      {formatDate(app.updated_at)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <Link
                        href={`/apps/${app.id}`}
                        className="inline-flex size-8 items-center justify-center rounded-md border border-zinc-200 text-zinc-600 hover:bg-zinc-100"
                        title={`Open ${app.name}`}
                      >
                        <ArrowRight className="size-4" aria-hidden />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}
