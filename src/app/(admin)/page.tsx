import { Activity, AlertTriangle, AppWindow, Bot, Users } from "lucide-react";
import Link from "next/link";
import { Panel } from "@/components/panel";
import { StatusBadge } from "@/components/status-badge";
import { getDashboardStats } from "@/lib/queries";
import { formatDate } from "@/lib/utils";

export default async function DashboardPage() {
  const stats = await getDashboardStats();
  const cards = [
    { label: "Total apps", value: stats.totalApps, icon: AppWindow },
    { label: "Active users", value: stats.activeUsers, icon: Users },
    { label: "Suspended users", value: stats.suspendedUsers, icon: AlertTriangle },
    { label: "Prompts needing review", value: stats.promptsNeedingReview, icon: Bot },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-950">
          Dashboard
        </h1>
        <p className="mt-1 text-sm text-zinc-500">
          Control surface for CricketQ, AthletiQ, access, prompts, and settings.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <Panel key={card.label}>
              <div className="flex items-center justify-between p-4">
                <div>
                  <p className="text-xs font-medium uppercase text-zinc-500">
                    {card.label}
                  </p>
                  <p className="mt-2 text-3xl font-semibold text-zinc-950">
                    {card.value}
                  </p>
                </div>
                <div className="flex size-10 items-center justify-center rounded-md bg-zinc-100 text-zinc-600">
                  <Icon className="size-5" aria-hidden />
                </div>
              </div>
            </Panel>
          );
        })}
      </div>

      <Panel
        title="Recent Admin Actions"
        description="Latest app and access changes written to ControlQ audit logs."
        action={
          <Link href="/audit-logs" className="text-sm font-medium text-blue-700">
            View all
          </Link>
        }
      >
        <div className="divide-y divide-zinc-200">
          {stats.recentActions.map((item) => (
            <div key={item.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <div className="flex size-8 items-center justify-center rounded-md bg-zinc-100 text-zinc-600">
                <Activity className="size-4" aria-hidden />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-medium text-zinc-950">{item.action}</p>
                  {"target_type" in item && <StatusBadge value={item.target_type} />}
                </div>
                <p className="text-xs text-zinc-500">{formatDate(item.created_at)}</p>
              </div>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}
