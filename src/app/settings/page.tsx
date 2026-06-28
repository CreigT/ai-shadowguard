import { revalidatePath } from "next/cache";
import { ShieldCheck } from "lucide-react";
import { requirePermission } from "@/lib/auth/context";
import { getPrisma } from "@/lib/db/client";
import { writeAuditLog } from "@/lib/audit/log";

async function updateExtensionProtection(formData: FormData) {
  "use server";

  const context = await requirePermission("extension:manage");
  const enabled = formData.get("enableBrowserExtensionProtection") === "on";

  await getPrisma().organization.update({
    where: { id: context.organization.id },
    data: { enableBrowserExtensionProtection: enabled },
  });

  await writeAuditLog(context, {
    action: "organization.browser_extension_protection.updated",
    entityType: "Organization",
    entityId: context.organization.id,
    metadata: { enabled },
  });

  revalidatePath("/settings");
}

export default async function SettingsPage() {
  const context = await requirePermission("extension:manage");

  return (
    <main className="min-h-screen bg-[#080b10] px-6 py-10 text-zinc-50">
      <section className="mx-auto max-w-4xl space-y-8">
        <div className="space-y-3">
          <p className="text-sm font-medium uppercase tracking-[0.2em] text-cyan-200">
            Organization settings
          </p>
          <h1 className="text-3xl font-semibold">Security controls</h1>
          <p className="max-w-2xl text-sm leading-6 text-zinc-400">
            Tenant-level controls are enforced by server-side API routes and database checks.
          </p>
        </div>

        <form
          action={updateExtensionProtection}
          className="rounded-lg border border-white/10 bg-white/[0.03] p-6"
        >
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="max-w-2xl space-y-3">
              <div className="flex items-center gap-3">
                <ShieldCheck className="h-5 w-5 text-cyan-200" aria-hidden="true" />
                <h2 className="text-lg font-semibold">Enable Browser Extension Protection</h2>
              </div>
              <p className="text-sm leading-6 text-zinc-400">
                Allows connected users who have completed MFA to fetch active policy settings
                and log redacted Shadow AI events from the browser extension. Raw pasted content
                is never accepted by the extension event API.
              </p>
            </div>

            <label className="flex min-w-40 items-center gap-3 rounded-md border border-white/10 bg-black/20 px-4 py-3 text-sm font-medium text-zinc-200">
              <input
                name="enableBrowserExtensionProtection"
                type="checkbox"
                className="h-4 w-4 accent-cyan-300"
                defaultChecked={context.organization.enableBrowserExtensionProtection}
              />
              Enabled
            </label>
          </div>

          <div className="mt-6 flex justify-end border-t border-white/10 pt-5">
            <button
              className="rounded-md bg-cyan-300 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-cyan-200"
              type="submit"
            >
              Save settings
            </button>
          </div>
        </form>
      </section>
    </main>
  );
}
