import Link from "next/link";
import { ShieldAlert } from "lucide-react";

export default function AccessDeniedPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f6f7f9] px-4">
      <section className="w-full max-w-md rounded-lg border border-zinc-200 bg-white p-6 text-center shadow-sm">
        <div className="mx-auto flex size-12 items-center justify-center rounded-lg bg-rose-50 text-rose-700">
          <ShieldAlert className="size-6" aria-hidden />
        </div>
        <h1 className="mt-4 text-lg font-semibold text-zinc-950">Access denied</h1>
        <p className="mt-2 text-sm text-zinc-500">
          Your account is authenticated but is not marked as a ControlQ admin.
        </p>
        <Link
          href="/login"
          className="mt-6 inline-flex h-10 items-center justify-center rounded-md bg-zinc-950 px-4 text-sm font-semibold text-white"
        >
          Back to login
        </Link>
      </section>
    </main>
  );
}
