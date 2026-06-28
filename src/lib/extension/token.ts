import "server-only";

import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { getPrisma } from "@/lib/db/client";

const TOKEN_PREFIX = "asg_ext";

export function createExtensionToken() {
  const secret = randomBytes(32).toString("base64url");
  const token = `${TOKEN_PREFIX}_${secret}`;

  return {
    token,
    tokenHash: hashExtensionToken(token),
  };
}

export function hashExtensionToken(token: string) {
  return createHash("sha256").update(token, "utf8").digest("hex");
}

export function isExtensionTokenFormat(token: string) {
  return token.startsWith(`${TOKEN_PREFIX}_`) && token.length >= 40;
}

export async function authenticateExtensionToken(authorizationHeader: string | null) {
  const token = parseBearerToken(authorizationHeader);

  if (!token || !isExtensionTokenFormat(token)) {
    return null;
  }

  const tokenHash = hashExtensionToken(token);
  const prisma = getPrisma();
  const record = await prisma.browserExtensionToken.findUnique({
    where: { tokenHash },
    include: {
      organization: true,
      user: true,
    },
  });

  if (!record || record.revokedAt) {
    return null;
  }

  const expectedHash = Buffer.from(record.tokenHash, "hex");
  const actualHash = Buffer.from(tokenHash, "hex");

  if (expectedHash.length !== actualHash.length || !timingSafeEqual(expectedHash, actualHash)) {
    return null;
  }

  await prisma.browserExtensionToken.update({
    where: { id: record.id },
    data: { lastUsedAt: new Date() },
  });

  return record;
}

function parseBearerToken(authorizationHeader: string | null) {
  if (!authorizationHeader) {
    return null;
  }

  const [scheme, token] = authorizationHeader.split(" ");

  if (scheme?.toLowerCase() !== "bearer" || !token) {
    return null;
  }

  return token.trim();
}
