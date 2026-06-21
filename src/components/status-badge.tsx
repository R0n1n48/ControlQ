import { cn } from "@/lib/utils";

const toneMap: Record<string, string> = {
  active: "border-emerald-200 bg-emerald-50 text-emerald-700",
  trial: "border-sky-200 bg-sky-50 text-sky-700",
  pending: "border-amber-200 bg-amber-50 text-amber-700",
  suspended: "border-orange-200 bg-orange-50 text-orange-700",
  disabled: "border-zinc-200 bg-zinc-100 text-zinc-600",
  past_due: "border-rose-200 bg-rose-50 text-rose-700",
  maintenance: "border-amber-200 bg-amber-50 text-amber-700",
  production: "border-blue-200 bg-blue-50 text-blue-700",
  staging: "border-violet-200 bg-violet-50 text-violet-700",
  local: "border-zinc-200 bg-zinc-100 text-zinc-600",
  live: "border-emerald-200 bg-emerald-50 text-emerald-700",
  test: "border-sky-200 bg-sky-50 text-sky-700",
  connected: "border-emerald-200 bg-emerald-50 text-emerald-700",
  "not connected": "border-rose-200 bg-rose-50 text-rose-700",
};

export function StatusBadge({
  value,
  className,
}: {
  value: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex min-h-6 items-center rounded-md border px-2 py-0.5 text-xs font-medium capitalize",
        toneMap[value] ?? "border-zinc-200 bg-white text-zinc-700",
        className,
      )}
    >
      {value.replaceAll("_", " ")}
    </span>
  );
}
