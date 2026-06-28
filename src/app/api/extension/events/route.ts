import { NextResponse } from "next/server";
import { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";
import { authenticateExtensionToken } from "@/lib/extension/token";
import { getPrisma } from "@/lib/db/client";

const EventSchema = z.object({
  occurredAt: z.string().datetime().optional(),
  domain: z.string().trim().min(1).max(255),
  url: z.string().trim().max(2048).optional(),
  action: z.enum(["ALLOWED", "BLOCKED", "UPLOADED", "DOWNLOADED", "LOGIN", "PASTE", "UNKNOWN"]).default("PASTE"),
  riskLevel: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]),
  riskScore: z.number().int().min(0).max(100),
  decision: z.enum(["proceed", "redact", "cancel"]),
  findings: z
    .array(
      z.object({
        type: z.string().max(80),
        label: z.string().max(120),
        riskLevel: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]),
        evidence: z.string().max(240),
      }),
    )
    .max(25),
  redactedPreview: z.string().max(4000).optional(),
});

export async function POST(request: Request) {
  const authRecord = await authenticateExtensionToken(request.headers.get("authorization"));

  if (!authRecord) {
    return NextResponse.json({ error: "Invalid extension token." }, { status: 401 });
  }

  if (!authRecord.organization.enableBrowserExtensionProtection) {
    return NextResponse.json(
      { error: "Browser Extension Protection is disabled for this organization." },
      { status: 403 },
    );
  }

  const body = EventSchema.parse(await request.json());
  const prisma = getPrisma();
  const knownDomain = await prisma.knownAIDomain.findFirst({
    where: {
      domain: body.domain,
      OR: [{ organizationId: authRecord.organizationId }, { organizationId: null }],
    },
    orderBy: { organizationId: "desc" },
  });

  const event = await prisma.shadowAIEvent.create({
    data: {
      organizationId: authRecord.organizationId,
      knownDomainId: knownDomain?.id,
      occurredAt: body.occurredAt ? new Date(body.occurredAt) : new Date(),
      actorEmail: authRecord.user.email,
      actorDepartment: authRecord.user.department,
      domain: body.domain,
      action: body.action,
      source: "BROWSER_EXTENSION",
      riskLevel: body.riskLevel,
      riskScore: body.riskScore,
      rawLogRedacted: {
        source: "Browser Extension",
        url: body.url,
        decision: body.decision,
        findings: body.findings,
        redactedPreview: body.redactedPreview,
      } satisfies Prisma.InputJsonValue,
    },
  });

  if (body.riskLevel === "HIGH" || body.riskLevel === "CRITICAL") {
    await prisma.alert.create({
      data: {
        organizationId: authRecord.organizationId,
        shadowEventId: event.id,
        title: `${body.riskLevel === "CRITICAL" ? "Critical" : "High"} risk AI paste detected`,
        description: `Browser Extension detected ${body.findings.length} risky finding(s) on ${body.domain}.`,
        severity: body.riskLevel,
      },
    });
  }

  return NextResponse.json({ id: event.id });
}
