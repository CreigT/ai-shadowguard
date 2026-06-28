# AI ShadowGuard Build Plan

## Product Goal

AI ShadowGuard is a production-capable multi-tenant B2B cybersecurity SaaS for governing employee AI usage, detecting sensitive data exposure, ingesting network logs for shadow AI activity, and producing real compliance evidence from database-backed workflows.

## Phase 0 Status

Status: Foundation implemented and verified.

Current scope:

- Created the project plan and architecture baseline.
- Scaffolded a Next.js App Router application with TypeScript, Tailwind, and linting.
- Added Prisma 7 with PostgreSQL driver adapter support.
- Added PostgreSQL models for organizations, memberships, RBAC, audit logging, policies, tool inventory, requests, scanner runs, known AI domains, shadow AI events, alerts, billing, and plan tiers.
- Added `.env.example` with required local and production environment variables.
- Implemented lazy Prisma initialization, Clerk-backed auth context, tenant resolution, RBAC permission helpers, tenant-scoped query helpers, audit logging helper, and basic redaction utility.
- Added development seed script for a sample organization and known AI domains.
- Pinned the Next.js Turbopack root to the project directory for Windows workspaces with parent lockfiles.
- Removed build-time Google font fetching so production builds work in restricted/offline environments.
- Ran lint and typecheck successfully.

## Architecture Decisions

- Framework: Next.js App Router with TypeScript and Server Components by default.
- UI: Tailwind CSS with shadcn/ui-compatible tokens and components introduced incrementally.
- Database: PostgreSQL through Prisma ORM. Neon is the recommended hosted Postgres provider.
- Auth: Clerk organizations are the production auth source. Local development can use explicit development bootstrap helpers only outside production.
- Payments: Stripe subscriptions, customer portal, and webhook-driven subscription state.
- AI Providers: Local rule-based scanning is mandatory first. OpenAI and Gemini calls must be behind a provider abstraction, org policy checks, user confirmation, and redaction safeguards.
- Tenant Isolation: Every sensitive query must be scoped by `organizationId` from the authenticated server context. Middleware/proxy may assist routing but is never the sole security boundary.
- Authorization: All sensitive actions must call server-side RBAC helpers before reading or mutating data.
- Audit: Security-relevant mutations append audit entries. Audit records are never updated or deleted by application flows.
- Data Storage: Sensitive scanner evidence is redacted by default. Raw evidence storage is disabled unless an organization setting explicitly allows it.

## Folder Structure

```text
src/
  app/
    (app)/
      overview/
      ai-tools/
      tool-requests/
      scanner/
      shadow-ai-events/
      alerts/
      policies/
      compliance/
      users/
      settings/
      billing/
    (marketing)/
    api/
  components/
    app-shell/
    ui/
  lib/
    auth/
    db/
    rbac/
    tenant/
    audit/
    scanner/
    shadow-ai/
    billing/
    ai/
  server/
    actions/
    queries/
prisma/
  schema.prisma
  seed.ts
docs/
  architecture.md
  security-model.md
```

## Security Model

- Organization data is partitioned by `organizationId` on all tenant-owned tables.
- `Membership` maps users to organizations and roles.
- Roles:
  - `OWNER`: full organization administration, billing, and destructive settings.
  - `SECURITY_ADMIN`: policy, inventory, scanner, alerts, compliance, and security review.
  - `MANAGER`: review employee requests for assigned workflows and view department-scoped activity.
  - `EMPLOYEE`: submit requests, view active policy guidance, and run permitted scans.
  - `AUDITOR`: read-only compliance and audit access.
- Server-side permissions are expressed as named capabilities rather than UI-only role checks.
- Query helpers require an organization context and expose tenant-scoped `where` builders.
- Route handlers and server actions validate input with Zod and check authorization before database access.
- Sensitive content redaction happens before persistence unless explicitly allowed by org settings.
- External AI calls require local scan completion, org policy allowance, and user confirmation.

## Phase Breakdown

1. Phase 0: Planning, project setup, Prisma schema, tenant foundation, RBAC helpers, env docs, lint/typecheck.
2. Phase 1: Clerk org auth, enterprise UI shell, organization switcher/settings, marketing pages, navigation.
3. Phase 2: Policy versioning and AI tool inventory with risk scoring and development seed data.
4. Phase 3: AI tool request workflow with role-based approval, comments, audit trail, and notifications.
5. Phase 4: Real sensitive data scanner for pasted/uploaded text with redacted evidence persistence.
6. Phase 5: Shadow AI log upload parser, known AI domains, events, risk scoring, and alerts.
7. Phase 6: Database-backed dashboard metrics, charts, alerts workflow, and empty states.
8. Phase 7: Audit/compliance reports and CSV/PDF exports from real data.
9. Phase 8: Stripe subscriptions, customer portal, webhooks, and plan enforcement.
10. Phase 9: Security hardening, tests, documentation, production build, and release readiness.

## Parallel Track: Browser Extension Companion

Status: MVP implemented and verified.

- Added a Manifest V3 Chrome extension in `/extension`.
- Kept detection privacy-first and local by default.
- Added a reusable SaaS-side local scanner and mirrored lightweight detection in the extension content script.
- Used Clerk for SaaS account connection and enforced MFA before issuing extension tokens.
- Used PostgreSQL + Prisma for organization settings, extension token hashes, and redacted Shadow AI event logging.
- Added `/settings` tenant toggle for Browser Extension Protection.
- Added extension API routes for token connection, policy fetch, and redacted event logging.
- Do not introduce Firebase for this MVP.
- See `EXTENSION_PLAN.md` for the detailed extension architecture, API contracts, and verification checklist.

## Verification Policy

After each phase:

- Run `npm run lint`.
- Run `npm run typecheck`.
- Run relevant unit, integration, or E2E tests.
- Fix all failures before advancing.
- Update this plan with completed status, decisions, and known risks.

## Verification Log

- 2026-06-28: `npm run db:generate` succeeded.
- 2026-06-28: `npm run lint` succeeded.
- 2026-06-28: `npm run typecheck` succeeded.
- 2026-06-28: `npm run verify` succeeded.
- 2026-06-28: `npm run build` succeeded.
- 2026-06-28: `npm run extension:typecheck` succeeded.
- 2026-06-28: `npm run extension:build` succeeded.
- 2026-06-28: Browser Extension Companion API routes compiled in `npm run build`.

## Open Risks

- Production auth depends on Clerk environment variables and organization configuration.
- Local database migrations require a valid PostgreSQL `DATABASE_URL`.
- Stripe, OpenAI, Gemini, and email integrations will remain disabled until their keys are configured, but production paths must fail closed.
