import "server-only";

type ClerkClaims = {
  fva?: unknown;
  acr?: unknown;
  mfa_verified?: unknown;
};

export function hasCompletedMfa(sessionClaims: ClerkClaims | null | undefined) {
  if (!sessionClaims) {
    return false;
  }

  if (sessionClaims.mfa_verified === true) {
    return true;
  }

  if (typeof sessionClaims.acr === "string" && sessionClaims.acr.toLowerCase().includes("multi")) {
    return true;
  }

  if (Array.isArray(sessionClaims.fva)) {
    const secondFactorAge = sessionClaims.fva[1];
    return typeof secondFactorAge === "number" && secondFactorAge >= 0;
  }

  return false;
}
