"use client";

import { useState } from "react";
import { Ban, CheckCircle2, Pencil, RotateCcw, Send, Trash2 } from "lucide-react";
import { Panel } from "@/components/panel";
import { StatusBadge } from "@/components/status-badge";
import type { AccessAuditLog, AppUser, ManagedApp } from "@/lib/types";
import { formatDate, fullName } from "@/lib/utils";

export function UserDetailClient({
  initialUser,
  apps,
  auditLogs,
}: {
  initialUser: AppUser;
  apps: ManagedApp[];
  auditLogs: AccessAuditLog[];
}) {
  const [user, setUser] = useState(initialUser);
  const [editingProfile, setEditingProfile] = useState(false);
  const [editingPlan, setEditingPlan] = useState(false);

  async function patchUser(payload: unknown) {
    const response = await fetch(`/api/users/${user.id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    const body = await response.json();
    if (!response.ok) {
      alert(body.error ?? "Could not update user");
      return null;
    }
    setUser(body.data);
    return body.data as AppUser;
  }

  async function saveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const saved = await patchUser({
      first_name: String(form.get("first_name") ?? ""),
      last_name: String(form.get("last_name") ?? ""),
      email: String(form.get("email") ?? ""),
      phone_number: String(form.get("phone_number") ?? "") || null,
      country: String(form.get("country") ?? "") || null,
      province_state: String(form.get("province_state") ?? "") || null,
      organisation_name: String(form.get("organisation_name") ?? "") || null,
      user_type: String(form.get("user_type") ?? "") || null,
      app_role: String(form.get("app_role") ?? "") || null,
      notes: String(form.get("notes") ?? "") || null,
    });
    if (saved) setEditingProfile(false);
  }

  async function savePlan(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const response = await fetch(`/api/users/${user.id}/change-plan`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        app_id: String(form.get("app_id") ?? user.app_id),
        plan_key: String(form.get("plan_key") ?? ""),
        billing_cycle: String(form.get("billing_cycle") ?? "") || null,
        access_status: String(form.get("access_status") ?? user.access_status),
        manual_override: form.get("manual_override") === "on",
        override_reason: String(form.get("override_reason") ?? "") || null,
        override_expires_at: null,
        stripe_customer_id: String(form.get("stripe_customer_id") ?? "") || null,
        stripe_subscription_id:
          String(form.get("stripe_subscription_id") ?? "") || null,
      }),
    });
    const body = await response.json();
    if (!response.ok) {
      alert(body.error ?? "Could not change plan");
      return;
    }
    setUser(body.data);
    setEditingPlan(false);
  }

  async function accessAction(action: "reset-access" | "disable-access") {
    const reason =
      action === "disable-access"
        ? prompt("Reason for disabling access?") ?? "Disabled by admin"
        : prompt("Reason for resetting access?") ?? "Reset by admin";
    const response = await fetch(`/api/users/${user.id}/${action}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ reason }),
    });
    const body = await response.json();
    if (!response.ok) {
      alert(body.error ?? "Could not update access");
      return;
    }
    setUser(body.data);
  }

  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_380px]">
      <div className="space-y-4">
        <Panel
          title="Profile Details"
          action={
            <button
              type="button"
              onClick={() => setEditingProfile(true)}
              className="inline-flex h-9 items-center gap-2 rounded-md border border-zinc-200 px-3 text-sm font-medium"
            >
              <Pencil className="size-4" aria-hidden />
              Edit
            </button>
          }
        >
          <dl className="grid gap-4 p-4 md:grid-cols-2">
            <Field label="Name" value={fullName(user.first_name, user.last_name)} />
            <Field label="Email" value={user.email} />
            <Field label="Phone" value={user.phone_number ?? "Not set"} />
            <Field label="Country" value={user.country ?? "Not set"} />
            <Field label="Province/state" value={user.province_state ?? "Not set"} />
            <Field label="Organisation" value={user.organisation_name ?? "Not set"} />
            <Field label="User type" value={user.user_type ?? "Not set"} />
            <Field label="App role" value={user.app_role ?? "Not set"} />
            <Field label="Notes" value={user.notes ?? "No internal note"} />
          </dl>
        </Panel>

        <Panel title="Usage and Activity">
          <div className="grid gap-4 p-4 md:grid-cols-2">
            <Placeholder title="Usage summary" />
            <Placeholder title="Recent activity" />
            <Placeholder title="Plan limits" />
            <Placeholder title="Last login" />
          </div>
        </Panel>

        <Panel title="Audit Log">
          <div className="divide-y divide-zinc-200">
            {auditLogs.map((log) => (
              <div key={log.id} className="px-4 py-3">
                <p className="text-sm font-medium">{log.action}</p>
                <p className="text-xs text-zinc-500">
                  {formatDate(log.created_at)} {log.reason ? `- ${log.reason}` : ""}
                </p>
              </div>
            ))}
            {auditLogs.length === 0 && (
              <div className="px-4 py-8 text-sm text-zinc-500">No audit history yet.</div>
            )}
          </div>
        </Panel>
      </div>

      <div className="space-y-4">
        <Panel title="Access">
          <div className="space-y-4 p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-zinc-500">Current status</span>
              <StatusBadge value={user.access_status} />
            </div>
            <div className="grid gap-2">
              <ActionButton onClick={() => accessAction("reset-access")} icon={RotateCcw}>
                Reset access
              </ActionButton>
              <ActionButton onClick={() => accessAction("disable-access")} icon={Ban}>
                Disable access
              </ActionButton>
              <ActionButton onClick={() => patchUser({ ...user, access_status: "active" })} icon={CheckCircle2}>
                Re-enable access
              </ActionButton>
              <ActionButton onClick={() => alert("Reset email placeholder")} icon={Send}>
                Send password reset
              </ActionButton>
              <ActionButton onClick={() => confirm("Delete user?") && alert("Delete route placeholder")} icon={Trash2}>
                Delete with confirmation
              </ActionButton>
            </div>
          </div>
        </Panel>

        <Panel
          title="Subscription / Access"
          action={
            <button
              type="button"
              onClick={() => setEditingPlan(true)}
              className="inline-flex h-9 items-center gap-2 rounded-md border border-zinc-200 px-3 text-sm font-medium"
            >
              <Pencil className="size-4" aria-hidden />
              Edit
            </button>
          }
        >
          <dl className="space-y-3 p-4">
            <Field label="App" value={user.managed_apps?.name ?? "Unknown"} />
            <Field label="Plan" value={user.plan_key ?? "None"} />
            <Field label="Billing cycle" value={user.billing_cycle ?? "Not set"} />
            <Field label="Manual override" value={user.manual_override ? "Enabled" : "Off"} />
            <Field label="Override reason" value={user.override_reason ?? "None"} />
            <Field label="Stripe customer" value={user.stripe_customer_id ?? "Placeholder"} />
            <Field label="Stripe subscription" value={user.stripe_subscription_id ?? "Placeholder"} />
          </dl>
        </Panel>
      </div>

      {editingProfile && (
        <Drawer title="Edit User Details" onClose={() => setEditingProfile(false)}>
          <form onSubmit={saveProfile} className="space-y-3">
            {[
              ["first_name", "First name", user.first_name],
              ["last_name", "Last name", user.last_name],
              ["email", "Email", user.email],
              ["phone_number", "Phone number", user.phone_number],
              ["country", "Country", user.country],
              ["province_state", "Province/state", user.province_state],
              ["organisation_name", "Organisation name", user.organisation_name],
              ["user_type", "User type", user.user_type],
              ["app_role", "App role", user.app_role],
            ].map(([name, label, value]) => (
              <Input key={name ?? ""} name={name ?? ""} label={label ?? ""} defaultValue={value ?? ""} />
            ))}
            <TextArea name="notes" label="Internal admin note" defaultValue={user.notes ?? ""} />
            <button className="h-10 w-full rounded-md bg-zinc-950 text-sm font-semibold text-white">
              Save user
            </button>
          </form>
        </Drawer>
      )}

      {editingPlan && (
        <Drawer title="Edit Subscription / Access" onClose={() => setEditingPlan(false)}>
          <form onSubmit={savePlan} className="space-y-3">
            <label className="block">
              <span className="text-sm font-medium text-zinc-700">App</span>
              <select name="app_id" defaultValue={user.app_id} className="mt-1 h-10 w-full rounded-md border border-zinc-300 px-3 text-sm">
                {apps.map((app) => (
                  <option key={app.id} value={app.id}>{app.name}</option>
                ))}
              </select>
            </label>
            <Input name="plan_key" label="Plan key" defaultValue={user.plan_key ?? ""} />
            <Input name="billing_cycle" label="Billing cycle" defaultValue={user.billing_cycle ?? ""} />
            <label className="block">
              <span className="text-sm font-medium text-zinc-700">Status</span>
              <select name="access_status" defaultValue={user.access_status} className="mt-1 h-10 w-full rounded-md border border-zinc-300 px-3 text-sm">
                {["active", "suspended", "disabled", "pending", "trial", "past_due"].map((status) => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input name="manual_override" type="checkbox" defaultChecked={user.manual_override} />
              Manual override
            </label>
            <Input name="override_reason" label="Override reason" defaultValue={user.override_reason ?? ""} />
            <Input name="stripe_customer_id" label="Stripe customer id placeholder" defaultValue={user.stripe_customer_id ?? ""} />
            <Input name="stripe_subscription_id" label="Stripe subscription id placeholder" defaultValue={user.stripe_subscription_id ?? ""} />
            <button className="h-10 w-full rounded-md bg-zinc-950 text-sm font-semibold text-white">
              Save access
            </button>
          </form>
        </Drawer>
      )}
    </div>
  );
}

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase text-zinc-500">{label}</dt>
      <dd className="mt-1 text-sm text-zinc-950">{value}</dd>
    </div>
  );
}

function Placeholder({ title }: { title: string }) {
  return (
    <div className="rounded-md border border-dashed border-zinc-300 p-4">
      <p className="text-sm font-medium">{title}</p>
      <p className="mt-1 text-xs text-zinc-500">Placeholder for future connector data.</p>
    </div>
  );
}

function ActionButton({
  onClick,
  icon: Icon,
  children,
}: {
  onClick: () => void;
  icon: React.ElementType;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex h-10 items-center gap-2 rounded-md border border-zinc-200 px-3 text-sm font-medium hover:bg-zinc-50"
    >
      <Icon className="size-4" aria-hidden />
      {children}
    </button>
  );
}

function Drawer({
  title,
  children,
  onClose,
}: {
  title: string;
  children: React.ReactNode;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 bg-zinc-950/30">
      <aside className="ml-auto flex h-full w-full max-w-xl flex-col overflow-y-auto bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-4">
          <h2 className="text-sm font-semibold">{title}</h2>
          <button type="button" onClick={onClose} className="rounded-md border border-zinc-200 px-3 py-1.5 text-sm">
            Close
          </button>
        </div>
        <div className="p-5">{children}</div>
      </aside>
    </div>
  );
}

function Input({
  label,
  name,
  defaultValue,
}: {
  label: string;
  name: string;
  defaultValue: string;
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-zinc-700">{label}</span>
      <input name={name} defaultValue={defaultValue} className="mt-1 h-10 w-full rounded-md border border-zinc-300 px-3 text-sm" />
    </label>
  );
}

function TextArea({
  label,
  name,
  defaultValue,
}: {
  label: string;
  name: string;
  defaultValue: string;
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-zinc-700">{label}</span>
      <textarea name={name} defaultValue={defaultValue} rows={4} className="mt-1 w-full rounded-md border border-zinc-300 p-3 text-sm" />
    </label>
  );
}
