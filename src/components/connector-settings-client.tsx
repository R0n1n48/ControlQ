"use client";

import { useState } from "react";
import { RefreshCw, Users } from "lucide-react";
import { Panel } from "@/components/panel";
import { StatusBadge } from "@/components/status-badge";
import type { ConnectorStatus } from "@/lib/connectors";

export function ConnectorSettingsClient({
  initialStatuses,
}: {
  initialStatuses: ConnectorStatus[];
}) {
  const [statuses, setStatuses] = useState(initialStatuses);
  const [loading, setLoading] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function refresh() {
    setLoading("status");
    setMessage(null);
    const response = await fetch("/api/connectors/status");
    const body = await response.json();
    setLoading(null);

    if (!response.ok) {
      setMessage(body.error ?? "Could not refresh connector status");
      return;
    }

    setStatuses(body.data);
  }

  async function syncUsers(appKey: string) {
    setLoading(appKey);
    setMessage(null);

    const response = await fetch(`/api/connectors/${appKey}/sync-users`, {
      method: "POST",
    });
    const body = await response.json();
    setLoading(null);

    if (!response.ok) {
      setMessage(body.error ?? "Could not sync users");
      return;
    }

    setMessage(
      `${body.data.app.name}: ${body.data.inserted} inserted, ${body.data.updated} updated, ${body.data.skipped} skipped.`,
    );
    await refresh();
  }

  return (
    <Panel
      title="Live App Connectors"
      description="Server-side Supabase connectors for CricketQ and AthletiQ."
      action={
        <button
          type="button"
          onClick={refresh}
          disabled={loading === "status"}
          className="inline-flex h-9 items-center gap-2 rounded-md border border-zinc-200 px-3 text-sm font-medium disabled:opacity-60"
        >
          <RefreshCw className="size-4" aria-hidden />
          Refresh
        </button>
      }
    >
      <div className="divide-y divide-zinc-200">
        {statuses.map((status) => (
          <div
            key={status.appKey}
            className="grid gap-3 px-4 py-4 md:grid-cols-[1fr_160px_160px]"
          >
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-semibold text-zinc-950">{status.name}</h2>
                <StatusBadge value={status.ok ? "connected" : "not connected"} />
              </div>
              <p className="mt-1 truncate text-xs text-zinc-500">
                {status.urlHost ?? "Missing project URL"}
              </p>
              {status.error && (
                <p className="mt-2 text-xs text-rose-600">{status.error}</p>
              )}
            </div>
            <div>
              <p className="text-xs font-medium uppercase text-zinc-500">Auth users</p>
              <p className="mt-1 text-sm font-semibold text-zinc-950">
                {status.authUserCount ?? "Unknown"}
              </p>
            </div>
            <div className="flex items-center md:justify-end">
              <button
                type="button"
                onClick={() => syncUsers(status.appKey)}
                disabled={!status.ok || loading === status.appKey}
                className="inline-flex h-9 items-center gap-2 rounded-md bg-zinc-950 px-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Users className="size-4" aria-hidden />
                Sync users
              </button>
            </div>
          </div>
        ))}
      </div>
      {message && (
        <div className="border-t border-zinc-200 bg-zinc-50 px-4 py-3 text-sm text-zinc-700">
          {message}
        </div>
      )}
    </Panel>
  );
}
