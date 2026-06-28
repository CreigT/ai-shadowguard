import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { getPrisma } from "@/lib/db/client";
import type { AuthContext } from "@/lib/auth/context";

type AuditInput = {
  action: string;
  entityType: string;
  entityId?: string;
  metadata?: Prisma.InputJsonValue;
  ipAddress?: string;
  userAgent?: string;
};

export async function writeAuditLog(context: AuthContext, input: AuditInput) {
  return getPrisma().auditLog.create({
    data: {
      organizationId: context.organization.id,
      actorUserId: context.user.id,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId,
      metadata: input.metadata,
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
    },
  });
}
