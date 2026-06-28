import type { Role } from "@/generated/prisma/enums";

export const PERMISSIONS = [
  "organization:manage",
  "billing:manage",
  "users:manage",
  "policies:read",
  "policies:write",
  "tools:read",
  "tools:write",
  "requests:create",
  "requests:review_manager",
  "requests:review_security",
  "scanner:run",
  "scanner:read",
  "shadow_ai:read",
  "shadow_ai:ingest",
  "alerts:read",
  "alerts:manage",
  "compliance:read",
  "audit:read",
  "extension:connect",
  "extension:manage",
] as const;

export type Permission = (typeof PERMISSIONS)[number];

export const ROLE_PERMISSIONS: Record<Role, ReadonlySet<Permission>> = {
  OWNER: new Set(PERMISSIONS),
  SECURITY_ADMIN: new Set([
    "policies:read",
    "policies:write",
    "tools:read",
    "tools:write",
    "requests:review_security",
    "scanner:run",
    "scanner:read",
    "shadow_ai:read",
    "shadow_ai:ingest",
    "alerts:read",
    "alerts:manage",
    "compliance:read",
    "audit:read",
    "extension:connect",
    "extension:manage",
  ]),
  MANAGER: new Set([
    "policies:read",
    "tools:read",
    "requests:create",
    "requests:review_manager",
    "scanner:run",
    "alerts:read",
    "extension:connect",
  ]),
  EMPLOYEE: new Set([
    "policies:read",
    "tools:read",
    "requests:create",
    "scanner:run",
    "extension:connect",
  ]),
  AUDITOR: new Set([
    "policies:read",
    "tools:read",
    "scanner:read",
    "shadow_ai:read",
    "alerts:read",
    "compliance:read",
    "audit:read",
    "extension:connect",
  ]),
};

export function roleHasPermission(role: Role, permission: Permission) {
  return ROLE_PERMISSIONS[role].has(permission);
}
