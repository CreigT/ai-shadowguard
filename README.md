# AI ShadowGuard

AI ShadowGuard is a practical **B2B cybersecurity SaaS for Shadow AI governance**. It is designed to help organizations adopt AI while reducing risks created by unapproved AI tools, sensitive-data exposure, weak governance, and unmanaged browser-based AI usage.

The project combines a multi-tenant web platform with policy management, tool approval workflows, sensitive-data scanning, compliance reporting, and an optional browser guardrail extension.

## Core Capabilities

- Multi-tenant organizational architecture
- AI tool governance and approval workflows
- Policy management
- Sensitive-data scanning
- Compliance-oriented reporting
- Role-based administration
- Browser extension companion
- Redacted security event logging
- MFA requirements for sensitive actions

## Security Architecture

AI ShadowGuard is designed around several important controls:

- Clerk organizations for tenant identity
- MFA before sensitive administrative and extension-token actions
- Explicit organizational roles
- Local browser scanning of sensitive pasted content
- Raw sensitive content is not intended to be sent to the SaaS by the browser guardrail
- Redacted evidence and security metadata are used for browser event logging
- Extension tokens should be revoked when users leave an organization or change roles

## Local Setup

1. Install dependencies:

```bash
npm install
```

2. Copy `.env.example` to `.env` and configure `DATABASE_URL`, Clerk keys, and any optional integration keys.

3. Generate the Prisma client:

```bash
npm run db:generate
```

4. Run migrations when PostgreSQL is configured:

```bash
npm run db:migrate
```

5. Start the application:

```bash
npm run dev
```

## Verification

```bash
npm run lint
npm run typecheck
npm run build
npm run extension:typecheck
npm run extension:build
```

A successful build alone is not sufficient production validation. Authentication, tenant isolation, MFA enforcement, database permissions, extension behavior, logging, and deployment configuration should also be tested in the target environment.

## Clerk MFA Requirement

Production deployments should use Clerk organizations and require MFA before sensitive actions.

Recommended configuration:

- Enable MFA
- Require MFA enrollment for organization members where appropriate
- Enforce MFA especially for Owner, Security Admin, and Manager roles
- Keep extension token issuance behind MFA
- Revoke extension tokens when a user leaves an organization or changes role

`POST /api/extension/connect` is intended to fail closed unless the active Clerk session shows MFA completion.

## Browser Extension Companion

The Chrome extension lives in `/extension`.

Build it:

```bash
npm run extension:typecheck
npm run extension:build
```

Install locally:

1. Open `chrome://extensions`
2. Enable Developer mode
3. Choose **Load unpacked**
4. Select the `/extension` folder

Connect it:

1. Open `/settings` in the SaaS
2. Enable Browser Extension Protection for the organization
3. Complete MFA with Clerk
4. Generate an extension token through `POST /api/extension/connect`
5. Enter the SaaS URL and token in the extension options page

## Browser Privacy Model

- Sensitive pasted content is scanned locally in the content script
- Raw content is not intended to be sent to the background worker
- Raw content is not intended to be sent to the SaaS
- Logged browser events contain redacted evidence and relevant security metadata rather than the raw sensitive content

See `EXTENSION_PLAN.md` and `extension/README.md` for implementation details.

## Intended Use

AI ShadowGuard is a defensive security and governance project. Organizations should validate the application's controls against their own legal, privacy, security, and compliance requirements before production adoption.

## Project Status

**Active development / cybersecurity portfolio project.**

The repository demonstrates practical work in AI governance, SaaS security, tenant isolation, browser security controls, MFA enforcement, and human-centered policy workflows.

---

**Sponsored by CREIGNIFICENT LLC.**
