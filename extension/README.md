# AI ShadowGuard Browser Extension Companion

This is the MVP Manifest V3 Chrome extension for local sensitive-data guardrails on public AI tools.

## Build

From the repository root:

```bash
npm run extension:typecheck
npm run extension:build
```

The extension loads files from `/extension`, with compiled scripts in `/extension/dist`.

## Install Locally

1. Open Chrome and go to `chrome://extensions`.
2. Enable Developer mode.
3. Click Load unpacked.
4. Select the `/extension` folder.

## Connect to AI ShadowGuard

1. In the SaaS, enable Organization Settings -> Enable Browser Extension Protection.
2. Make sure your Clerk account has completed MFA.
3. Call `POST /api/extension/connect` from an authenticated SaaS session to generate an extension token.
4. Open the extension options page.
5. Enter the SaaS URL and token.
6. Save connection. The extension fetches active policy through `/api/extension/policy`.

The token is shown once by the SaaS and stored locally by Chrome. The database stores only the SHA-256 token hash.

## Privacy Model

- Paste contents are scanned locally in the content script.
- Raw pasted text is not sent to the background service worker.
- Raw pasted text is not sent to the SaaS.
- Event logging sends only risk level, risk score, user decision, redacted findings, redacted preview, domain, and URL.

## Supported Sites

- ChatGPT: `chat.openai.com`, `chatgpt.com`
- Claude: `claude.ai`
- Gemini: `gemini.google.com`
- Microsoft Copilot: `copilot.microsoft.com`
- Perplexity: `www.perplexity.ai`

## MFA Requirement

Configure Clerk to require MFA for production users, especially Owner, Security Admin, and Manager roles. The connect API fails closed unless the Clerk session includes MFA completion evidence.

Recommended Clerk setup:

1. Enable multi-factor authentication in the Clerk dashboard.
2. Require MFA enrollment for organization members.
3. Require fresh MFA before issuing extension tokens.
4. Rotate or revoke extension tokens when a user leaves an organization.

## Verification

1. Build the extension.
2. Load it unpacked.
3. Connect with an MFA-completed account and a valid extension token.
4. Open a supported AI domain.
5. Paste a test value such as `4111 1111 1111 1111` or `password = "CorrectHorseBatteryStaple!"`.
6. Confirm the warning appears.
7. Choose Proceed, Redact, or Cancel.
8. Confirm a redacted Browser Extension event is created in the SaaS.
