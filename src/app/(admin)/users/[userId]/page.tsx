import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { UserDetailClient } from "@/components/user-detail-client";
import { StatusBadge } from "@/components/status-badge";
import { getUser, listApps, listAuditLogs } from "@/lib/queries";
import type { AccessAuditLog } from "@/lib/types";
import { fullName } from "@/lib/utils";

type Params = Promise<{ userId: string }>;

export default async function UserDetailPage({ params }: { params: Params }) {
  const { userId } = await params;
  const [user, apps, logs] = await Promise.all([
    getUser(userId),
    listApps(),
    listAuditLogs(100),
  ]);

  if (!user) notFound();

  const accessLogs = logs.filter(
    (log): log is AccessAuditLog =>
      "app_user_id" in log && log.app_user_id === user.id,
  );

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/users"
          className="mb-3 inline-flex items-center gap-2 text-sm font-medium text-zinc-600"
        >
          <ArrowLeft className="size-4" aria-hidden />
          Users
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-950">
            {fullName(user.first_name, user.last_name)}
          </h1>
          <StatusBadge value={user.access_status} />
        </div>
        <p className="mt-1 text-sm text-zinc-500">{user.email}</p>
      </div>
      <UserDetailClient initialUser={user} apps={apps} auditLogs={accessLogs} />
    </div>
  );
}
