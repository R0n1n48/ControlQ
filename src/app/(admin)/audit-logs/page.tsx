import { Activity } from "lucide-react";
import { Panel } from "@/components/panel";
import { StatusBadge } from "@/components/status-badge";
import { listAuditLogs } from "@/lib/queries";
import { formatDate } from "@/lib/utils";

export default async function AuditLogsPage() {
  const logs = await listAuditLogs(100);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-950">
          Audit Logs
        </h1>
        <p className="mt-1 text-sm text-zinc-500">
          App configuration and user-access changes captured by ControlQ.
        </p>
      </div>

      <Panel title="Recent Activity">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-zinc-200 text-sm">
            <thead className="bg-zinc-50 text-left text-xs uppercase text-zinc-500">
              <tr>
                <th className="px-4 py-3 font-medium">Action</th>
                <th className="px-4 py-3 font-medium">Type</th>
                <th className="px-4 py-3 font-medium">App</th>
                <th className="px-4 py-3 font-medium">Reason</th>
                <th className="px-4 py-3 font-medium">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 bg-white">
              {logs.map((log) => (
                <tr key={log.id}>
                  <td className="whitespace-nowrap px-4 py-3">
                    <div className="flex items-center gap-2">
                      <Activity className="size-4 text-zinc-400" aria-hidden />
                      <span className="font-medium text-zinc-950">{log.action}</span>
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <StatusBadge value={"target_type" in log ? log.target_type : "access"} />
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    {log.managed_apps?.name ?? "Unknown"}
                  </td>
                  <td className="px-4 py-3 text-zinc-500">
                    {"reason" in log ? log.reason ?? "None" : "None"}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-zinc-500">
                    {formatDate(log.created_at)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}
