import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { AppDetailClient } from "@/components/app-detail-client";
import { StatusBadge } from "@/components/status-badge";
import { getAppBundle } from "@/lib/queries";

type SearchParams = Promise<{ tab?: string }>;
type Params = Promise<{ appId: string }>;

export default async function AppDetailPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  const [{ appId }, query] = await Promise.all([params, searchParams]);
  const bundle = await getAppBundle(appId);
  if (!bundle) notFound();

  const tab = ["overview", "variables", "prompts", "settings"].includes(query.tab ?? "")
    ? (query.tab as "overview" | "variables" | "prompts" | "settings")
    : "overview";

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/apps"
          className="mb-3 inline-flex items-center gap-2 text-sm font-medium text-zinc-600"
        >
          <ArrowLeft className="size-4" aria-hidden />
          Apps
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-950">
            {bundle.app.name}
          </h1>
          <StatusBadge value={bundle.app.status} />
          <StatusBadge value={bundle.app.environment} />
        </div>
        <p className="mt-1 font-mono text-sm text-zinc-500">{bundle.app.app_key}</p>
      </div>
      <AppDetailClient bundle={bundle} initialTab={tab} />
    </div>
  );
}
