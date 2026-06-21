"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, Search } from "lucide-react";
import { EmptyState, Panel } from "@/components/panel";
import { StatusBadge } from "@/components/status-badge";
import type { AppUser, ManagedApp } from "@/lib/types";
import { formatDate, fullName } from "@/lib/utils";

export function UsersClient({ users, apps }: { users: AppUser[]; apps: ManagedApp[] }) {
  const [search, setSearch] = useState("");
  const [appId, setAppId] = useState("all");
  const [role, setRole] = useState("all");
  const [plan, setPlan] = useState("all");
  const [status, setStatus] = useState("all");

  const filtered = useMemo(
    () =>
      users.filter((user) => {
        const haystack = `${fullName(user.first_name, user.last_name)} ${user.email}`.toLowerCase();
        return (
          (appId === "all" || user.app_id === appId) &&
          (role === "all" || user.app_role === role || user.user_type === role) &&
          (plan === "all" || user.plan_key === plan) &&
          (status === "all" || user.access_status === status) &&
          (!search || haystack.includes(search.toLowerCase()))
        );
      }),
    [appId, plan, role, search, status, users],
  );

  const roles = Array.from(
    new Set(users.flatMap((user) => [user.app_role, user.user_type]).filter(Boolean)),
  ) as string[];
  const plans = Array.from(new Set(users.map((user) => user.plan_key).filter(Boolean))) as string[];

  return (
    <div className="space-y-4">
      <Panel>
        <div className="grid gap-3 p-4 md:grid-cols-5">
          <div className="relative md:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-zinc-400" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="h-10 w-full rounded-md border border-zinc-300 pl-9 pr-3 text-sm"
              placeholder="Search name or email"
            />
          </div>
          <Filter value={appId} onChange={setAppId} options={apps.map((app) => [app.id, app.name])} all="All apps" />
          <Filter value={role} onChange={setRole} options={roles.map((item) => [item, item])} all="All roles" />
          <Filter value={status} onChange={setStatus} options={["active", "suspended", "disabled", "pending", "trial", "past_due"].map((item) => [item, item])} all="All statuses" />
          <Filter value={plan} onChange={setPlan} options={plans.map((item) => [item, item])} all="All plans" />
        </div>
      </Panel>

      <Panel title="Users Across Apps">
        {filtered.length === 0 ? (
          <EmptyState title="No users found" detail="Adjust the filters or sync users into ControlQ." />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-zinc-200 text-sm">
              <thead className="bg-zinc-50 text-left text-xs uppercase text-zinc-500">
                <tr>
                  <th className="px-4 py-3 font-medium">User</th>
                  <th className="px-4 py-3 font-medium">App</th>
                  <th className="px-4 py-3 font-medium">Role</th>
                  <th className="px-4 py-3 font-medium">Plan</th>
                  <th className="px-4 py-3 font-medium">Access</th>
                  <th className="px-4 py-3 font-medium">Last login</th>
                  <th className="px-4 py-3 font-medium">Created</th>
                  <th className="px-4 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 bg-white">
                {filtered.map((user) => (
                  <tr key={user.id} className="hover:bg-zinc-50">
                    <td className="px-4 py-3">
                      <p className="font-medium text-zinc-950">
                        {fullName(user.first_name, user.last_name)}
                      </p>
                      <p className="text-xs text-zinc-500">{user.email}</p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      {user.managed_apps?.name ?? apps.find((app) => app.id === user.app_id)?.name}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      {user.app_role ?? user.user_type ?? "Not set"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">{user.plan_key ?? "None"}</td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <StatusBadge value={user.access_status} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-zinc-500">Placeholder</td>
                    <td className="whitespace-nowrap px-4 py-3 text-zinc-500">
                      {formatDate(user.created_at)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <Link
                        href={`/users/${user.id}`}
                        className="inline-flex size-8 items-center justify-center rounded-md border border-zinc-200 text-zinc-600 hover:bg-zinc-100"
                        title={`Open ${user.email}`}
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

function Filter({
  value,
  onChange,
  options,
  all,
}: {
  value: string;
  onChange: (value: string) => void;
  options: Array<[string, string]>;
  all: string;
}) {
  return (
    <select
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className="h-10 rounded-md border border-zinc-300 bg-white px-3 text-sm"
    >
      <option value="all">{all}</option>
      {options.map(([optionValue, label]) => (
        <option key={optionValue} value={optionValue}>
          {label}
        </option>
      ))}
    </select>
  );
}
