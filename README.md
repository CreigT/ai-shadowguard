# AI ShadowGuard

AI ShadowGuard is a practical B2B cybersecurity SaaS that helps organizations safely adopt AI without the hidden risks of Shadow AI. It combines a multi-tenant web platform for policy management, tool approval workflows, sensitive-data scanning, compliance reporting, and an optional real-time browser guardrail extension.

## Local Setup

1. Install dependencies:

```bash
npm install
```

2. Copy `.env.example` to `.env` and fill in `DATABASE_URL`, Clerk keys, and any optional integration keys.

3. Generate Prisma client:

```bash
npm run db:generate
```

4. Run migrations when a PostgreSQL database is configured:

```bash
npm run db:migrate
```

5. Start the app:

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

## Clerk MFA Requirement

Production deployments must use Clerk organizations and require MFA before sensitive actions.

Recommended Clerk configuration:

- Enable MFA in Clerk dashboard.
- Require MFA enrollment for organization members.
- Enforce MFA especially for Owner, Security Admin, and Manager roles.
- Keep extension token issuance behind MFA. `POST /api/extension/connect` fails closed unless the active Clerk session shows MFA completion.
- Revoke extension tokens when a user leaves an organization or changes role.

## Browser Extension Companion

The MVP Chrome extension lives in `/extension`.

Build it:

```bash
npm run extension:typecheck
npm run extension:build
```

Install locally:

1. Open `chrome://extensions`.
2. Enable Developer mode.
3. Choose Load unpacked.
4. Select the `/extension` folder.

Connect it:

1. In the SaaS, go to `/settings`.
2. Enable Browser Extension Protection for the organization.
3. Complete MFA with Clerk.
4. Generate an extension token through `POST /api/extension/connect`.
5. Open the extension options page and enter the SaaS URL plus token.

Privacy model:

- Sensitive pasted content is scanned locally in the content script.
- Raw content is not sent to the background worker.
- Raw content is not sent to the SaaS.
- Logged browser events include only redacted evidence, risk level, risk score, user decision, domain, and URL.

See `EXTENSION_PLAN.md` and `extension/README.md` for implementation details.
