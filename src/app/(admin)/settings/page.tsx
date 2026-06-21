import { KeyRound, ShieldCheck, Workflow } from "lucide-react";
import { ConnectorSettingsClient } from "@/components/connector-settings-client";
import { Panel } from "@/components/panel";
import { getConnectorStatuses } from "@/lib/connectors";

const items = [
  {
    title: "Admin roles",
    detail: "Owners, admins, and support users are stored in controlq_admins.",
    icon: ShieldCheck,
  },
  {
    title: "Secret handling",
    detail: "Secret app variables are masked by default and revealed only by admin action.",
    icon: KeyRound,
  },
  {
    title: "Project connectors",
    detail:
      "CricketQ and AthletiQ use server-only Supabase service-role connectors.",
    icon: Workflow,
  },
];

export default async function SettingsPage() {
  const connectorStatuses = await getConnectorStatuses();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-950">Settings</h1>
        <p className="mt-1 text-sm text-zinc-500">
          ControlQ application-level guardrails and future integration notes.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <Panel key={item.title}>
              <div className="p-4">
                <div className="flex size-9 items-center justify-center rounded-md bg-zinc-100 text-zinc-600">
                  <Icon className="size-5" aria-hidden />
                </div>
                <h2 className="mt-4 text-sm font-semibold text-zinc-950">{item.title}</h2>
                <p className="mt-2 text-sm leading-6 text-zinc-500">{item.detail}</p>
              </div>
            </Panel>
          );
        })}
      </div>

      <ConnectorSettingsClient initialStatuses={connectorStatuses} />
    </div>
  );
}
