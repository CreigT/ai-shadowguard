# Security Policy

AI ShadowGuard is a multi-tenant security and governance application. Tenant isolation, identity, sensitive-data handling, and extension-token controls are security boundaries.

## Baseline Requirements

- Never commit database credentials, Clerk secrets, Stripe secrets, AI API keys, extension tokens, or production customer data.
- Require authenticated organization context before tenant-scoped operations.
- Enforce authorization server-side; UI visibility is not an authorization control.
- Require MFA for sensitive administrative actions and extension-token issuance.
- Keep raw sensitive browser content local where the documented privacy model requires it.
- Log redacted evidence rather than raw sensitive content.
- Revoke extension tokens when membership or role authorization ends.
- Validate webhook signatures and external inputs before processing.
- Use least-privilege database and integration credentials.
- Test tenant isolation explicitly before production release.

## Reporting

Do not publish customer data, secrets, tenant information, or actionable exploit details in public issues. Report sensitive concerns privately to the project owner.

---

**Sponsored by CREIGNIFICENT LLC.**
