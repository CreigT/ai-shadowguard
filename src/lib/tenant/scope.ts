import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import type { AuthContext } from "@/lib/auth/context";

type TenantScopedWhere = {
  organizationId?: string;
};

export function tenantWhere<T extends TenantScopedWhere>(
  context: Pick<AuthContext, "organization">,
  where?: Omit<T, "organizationId">,
): T {
  return {
    ...(where ?? {}),
    organizationId: context.organization.id,
  } as T;
}

export function organizationRelationWhere(context: Pick<AuthContext, "organization">) {
  return {
    organization: {
      id: context.organization.id,
    },
  } satisfies Prisma.MembershipWhereInput;
}
