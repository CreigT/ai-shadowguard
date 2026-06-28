import Link from "next/link";
import {
  ArrowRight,
  Database,
  LockKeyhole,
  Radar,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";

const foundationCards: Array<{
  title: string;
  body: string;
  Icon: LucideIcon;
}> = [
  {
    title: "Tenant isolation",
    body: "Every production query is scoped by organization.",
    Icon: LockKeyhole,
  },
  {
    title: "Real persistence",
    body: "Dashboards and workflows are backed by PostgreSQL.",
    Icon: Database,
  },
  {
    title: "Shadow AI ready",
    body: "Log events, alerts, scans, and audit trails are modeled.",
    Icon: Radar,
  },
];

export default function Home() {
  return (
    <main className="min-h-screen bg-[#080b10] text-zinc-50">
      <section className="mx-auto flex min-h-screen w-full max-w-6xl flex-col justify-center gap-12 px-6 py-16">
        <nav className="flex items-center justify-between border-b border-white/10 pb-5">
          <div className="flex items-center gap-3 text-sm font-semibold uppercase tracking-[0.18em] text-cyan-200">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            AI ShadowGuard
          </div>
          <Link
            className="inline-flex items-center gap-2 rounded-md border border-cyan-300/30 px-4 py-2 text-sm font-medium text-cyan-100 transition hover:border-cyan-200 hover:bg-cyan-300/10"
            href="/overview"
          >
            Open console
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </nav>

        <div className="grid gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:items-end">
          <div className="space-y-7">
            <p className="text-sm font-medium uppercase tracking-[0.22em] text-cyan-200">
              AI governance for security teams
            </p>
            <h1 className="max-w-4xl text-5xl font-semibold leading-tight text-white sm:text-6xl">
              Detect shadow AI, prevent sensitive data exposure, and prove governance.
            </h1>
            <p className="max-w-2xl text-lg leading-8 text-zinc-300">
              Phase 0 establishes the production foundation: tenant-scoped data models,
              server-side RBAC, Prisma persistence, and fail-closed integration boundaries.
            </p>
          </div>

          <div className="grid gap-3">
            {foundationCards.map(({ title, body, Icon }) => (
              <div
                className="rounded-lg border border-white/10 bg-white/[0.03] p-5"
                key={title}
              >
                <Icon className="mb-4 h-5 w-5 text-cyan-200" aria-hidden="true" />
                <h2 className="text-base font-semibold text-white">{title}</h2>
                <p className="mt-2 text-sm leading-6 text-zinc-400">{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
