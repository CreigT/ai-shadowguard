import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { z } from "zod";
import { createExtensionToken } from "@/lib/extension/token";
import { getAuthContext, assertPermission } from "@/lib/auth/context";
import { hasCompletedMfa } from "@/lib/auth/mfa";
import { getPrisma } from "@/lib/db/client";
import { writeAuditLog } from "@/lib/audit/log";

const ConnectRequestSchema = z.object({
  label: z.string().trim().min(1).max(80).default("Chrome extension"),
});

export async function POST(request: Request) {
  const context = await getAuthContext();
  assertPermission(context, "extension:connect");

  if (!context.organization.enableBrowserExtensionProtection) {
    return NextResponse.json(
      { error: "Browser Extension Protection is not enabled for this organization." },
      { status: 403 },
    );
  }

  const session = await auth();
  if (!hasCompletedMfa(session.sessionClaims)) {
    return NextResponse.json(
      { error: "MFA is required before connecting the browser extension." },
      { status: 403 },
    );
  }

  const body = ConnectRequestSchema.parse(await request.json().catch(() => ({})));
  const { token, tokenHash } = createExtensionToken();
  const prisma = getPrisma();

  await prisma.browserExtensionToken.create({
    data: {
      organizationId: context.organization.id,
      userId: context.user.id,
      tokenHash,
      label: body.label,
      mfaVerifiedAt: new Date(),
    },
  });

  await writeAuditLog(context, {
    action: "browser_extension.connected",
    entityType: "BrowserExtensionToken",
    metadata: { label: body.label },
  });

  return NextResponse.json({
    token,
    organization: {
      id: context.organization.id,
      name: context.organization.name,
      slug: context.organization.slug,
    },
    policyUrl: `${process.env.NEXT_PUBLIC_APP_URL ?? ""}/policies`,
  });
}
