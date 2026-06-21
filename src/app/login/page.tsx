import { ShieldCheck } from "lucide-react";
import { LoginForm } from "@/components/login-form";
import { hasSupabaseEnv } from "@/lib/supabase/server";

type SearchParams = Promise<{ next?: string }>;

export default async function LoginPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const demoMode = !hasSupabaseEnv();
  const { next } = await searchParams;

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f6f7f9] px-4">
      <section className="w-full max-w-md rounded-lg border border-zinc-200 bg-white p-6 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-lg bg-zinc-950 text-white">
            <ShieldCheck className="size-5" aria-hidden />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-zinc-950">ControlQ</h1>
            <p className="text-sm text-zinc-500">Admin-only login</p>
          </div>
        </div>
        <LoginForm demoMode={demoMode} nextPath={next ?? "/"} />
      </section>
    </main>
  );
}
