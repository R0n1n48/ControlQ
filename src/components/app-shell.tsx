"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  AppWindow,
  Gauge,
  LogOut,
  Settings,
  ShieldCheck,
  Users,
} from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { cn } from "@/lib/utils";
import type { AdminContext } from "@/lib/auth";

const navItems = [
  { href: "/", label: "Dashboard", icon: Gauge },
  { href: "/apps", label: "Apps", icon: AppWindow },
  { href: "/users", label: "Users", icon: Users },
  { href: "/audit-logs", label: "Audit Logs", icon: Activity },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function AppShell({
  context,
  children,
}: {
  context: AdminContext;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  async function signOut() {
    if (context.demoMode) {
      router.push("/login");
      return;
    }

    const supabase = createSupabaseBrowserClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-[#f6f7f9] text-zinc-900">
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 border-r border-zinc-200 bg-white lg:block">
        <div className="flex h-16 items-center gap-3 border-b border-zinc-200 px-5">
          <div className="flex size-9 items-center justify-center rounded-lg bg-zinc-950 text-white">
            <ShieldCheck className="size-5" aria-hidden />
          </div>
          <div>
            <p className="text-sm font-semibold">ControlQ</p>
            <p className="text-xs text-zinc-500">Internal admin</p>
          </div>
        </div>
        <nav className="space-y-1 px-3 py-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex h-10 items-center gap-3 rounded-md px-3 text-sm font-medium text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950",
                  active && "bg-zinc-950 text-white hover:bg-zinc-950 hover:text-white",
                )}
              >
                <Icon className="size-4" aria-hidden />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-10 flex min-h-16 items-center justify-between border-b border-zinc-200 bg-white/95 px-4 backdrop-blur lg:px-6">
          <div className="min-w-0">
            <p className="text-xs font-medium uppercase text-zinc-500">Admin backend</p>
            <p className="truncate text-sm font-semibold text-zinc-950">
              {context.admin.email}
            </p>
          </div>
          <div className="flex items-center gap-3">
            {context.demoMode && (
              <span className="rounded-md border border-amber-200 bg-amber-50 px-2 py-1 text-xs font-medium text-amber-700">
                Demo data
              </span>
            )}
            <span className="rounded-md border border-zinc-200 bg-white px-2 py-1 text-xs font-medium capitalize text-zinc-600">
              {context.admin.role}
            </span>
            <button
              type="button"
              onClick={signOut}
              className="inline-flex size-9 items-center justify-center rounded-md border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-100"
              title="Sign out"
            >
              <LogOut className="size-4" aria-hidden />
            </button>
          </div>
        </header>

        <nav className="flex gap-2 overflow-x-auto border-b border-zinc-200 bg-white px-4 py-2 lg:hidden">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "inline-flex h-9 shrink-0 items-center gap-2 rounded-md px-3 text-sm font-medium text-zinc-600",
                  active && "bg-zinc-950 text-white",
                )}
              >
                <Icon className="size-4" aria-hidden />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <main className="mx-auto w-full max-w-7xl px-4 py-6 lg:px-6">{children}</main>
      </div>
    </div>
  );
}
