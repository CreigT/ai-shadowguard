import { NextResponse } from "next/server";
import { authenticateExtensionToken } from "@/lib/extension/token";
import { getPrisma } from "@/lib/db/client";

export async function GET(request: Request) {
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

  const prisma = getPrisma();
  const [knownDomains, tools, activePolicies] = await Promise.all([
    prisma.knownAIDomain.findMany({
      where: {
        OR: [{ organizationId: authRecord.organizationId }, { organizationId: null }],
      },
      select: { domain: true, vendor: true, defaultStatus: true },
      orderBy: { domain: "asc" },
    }),
    prisma.aITool.findMany({
      where: { organizationId: authRecord.organizationId },
      select: { name: true, vendor: true, domain: true, status: true, riskLevel: true },
      orderBy: { name: "asc" },
    }),
    prisma.policy.findMany({
      where: {
        organizationId: authRecord.organizationId,
        status: "ACTIVE",
      },
      include: {
        versions: {
          orderBy: { version: "desc" },
          take: 1,
        },
      },
      orderBy: { updatedAt: "desc" },
    }),
  ]);

  return NextResponse.json({
    organization: {
      id: authRecord.organization.id,
      name: authRecord.organization.name,
      slug: authRecord.organization.slug,
    },
    protection: {
      enabled: authRecord.organization.enableBrowserExtensionProtection,
      externalAiAllowed: authRecord.organization.allowExternalAiProcessing,
      rawEvidenceStorageAllowed: authRecord.organization.allowRawEvidenceStorage,
    },
    knownDomains,
    tools,
    activePolicies: activePolicies.map((policy) => ({
      id: policy.id,
      title: policy.title,
      department: policy.department,
      effectiveFrom: policy.effectiveFrom,
      latestVersion: policy.versions[0]
        ? {
            version: policy.versions[0].version,
            guidance: policy.versions[0].plainEnglishGuidance,
            prohibitedDataTypes: policy.versions[0].prohibitedDataTypes,
            rules: policy.versions[0].rules,
          }
        : null,
    })),
  });
}
