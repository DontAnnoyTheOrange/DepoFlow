import type { Metadata } from "next";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <main className="grid min-h-dvh lg:grid-cols-[1.1fr_1fr]">
      <section className="flex flex-col justify-between gap-6 bg-depot p-8 text-white lg:p-14">
        <p className="font-display text-2xl font-bold">
          <span className="mr-2 inline-block h-5 w-1.5 rounded-sm bg-signal" aria-hidden />
          DepoFlow
        </p>
        <div className="hidden lg:block">
          <p className="max-w-md font-display text-5xl font-bold leading-tight">Every customer, from first message to closed deal.</p>
          <div className="relative mt-10 flex max-w-md justify-between text-sm text-white/70" aria-hidden>
            <span className="absolute left-2 right-2 top-[9px] h-0.5 bg-signal" />
            {["Lead", "Contacted", "Proposal", "Won"].map((s) => (
              <span key={s} className="relative flex flex-col items-center gap-2">
                <span className="size-5 rounded-full border-4 border-signal bg-depot" />
                {s}
              </span>
            ))}
          </div>
        </div>
        <p className="text-sm text-white/60">The Depot Station, internal use only</p>
      </section>
      <section className="flex items-start justify-center p-6 lg:items-center">
        <div className="w-full max-w-sm">
          <h1 className="text-3xl">Log in</h1>
          <p className="mb-6 mt-1 text-sm text-muted-foreground">Use your work account. Ask a Super Admin if you need one.</p>
          <LoginForm next={next ?? ""} />
        </div>
      </section>
    </main>
  );
}
