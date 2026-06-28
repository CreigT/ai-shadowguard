import "server-only";

import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import type { Membership, Organization, User } from "@/generated/prisma/client";
import type { Role } from "@/generated/prisma/enums";
import { getPrisma } from "@/lib/db/client";
import { roleHasPermission, type Permission } from "@/lib/rbac/permissions";

export type AuthContext = {
  clerkUserId: string;
  clerkOrgId: string | null;
  user: User;
  organization: Organization;
  membership: Membership & { role: Role };
};

export class AuthorizationError extends Error {
  constructor(message = "You are not authorized to perform this action.") {
    super(message);
    this.name = "AuthorizationError";
  }
}

export async function getAuthContext(): Promise<AuthContext> {
  const session = await auth();
  const clerkUserId = session.userId;
  const clerkOrgId = session.orgId;

  if (!clerkUserId) {
    redirect("/sign-in");
  }

  const prisma = getPrisma();
  const user = await prisma.user.findUnique({
    where: { clerkUserId },
  });

  if (!user) {
    throw new AuthorizationError("Authenticated user has not been provisioned.");
  }

  const membership = await prisma.membership.findFirst({
    where: {
      userId: user.id,
      status: "ACTIVE",
      organization: clerkOrgId
        ? { clerkOrgId }
        : process.env.DEV_ORGANIZATION_ID
          ? { id: process.env.DEV_ORGANIZATION_ID }
          : undefined,
    },
    include: { organization: true },
    orderBy: { createdAt: "asc" },
  });

  if (!membership) {
    throw new AuthorizationError("No active organization membership was found.");
  }

  return {
    clerkUserId,
    clerkOrgId: clerkOrgId ?? null,
    user,
    organization: membership.organization,
    membership,
  };
}

export function assertPermission(context: AuthContext, permission: Permission) {
  if (!roleHasPermission(context.membership.role, permission)) {
    throw new AuthorizationError();
  }
}

export async function requirePermission(permission: Permission) {
  const context = await getAuthContext();
  assertPermission(context, permission);
  return context;
}
