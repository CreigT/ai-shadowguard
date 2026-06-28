import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is required to run the seed script.");
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

async function main() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Refusing to run development seed in production.");
  }

  const organization = await prisma.organization.upsert({
    where: { slug: "acme-security" },
    update: {},
    create: {
      name: "Acme Security",
      slug: "acme-security",
      planTier: "PRO",
      allowRawEvidenceStorage: false,
      allowExternalAiProcessing: false,
    },
  });

  await prisma.knownAIDomain.createMany({
    data: [
      { organizationId: organization.id, domain: "chat.openai.com", vendor: "OpenAI", defaultStatus: "RESTRICTED" },
      { organizationId: organization.id, domain: "claude.ai", vendor: "Anthropic", defaultStatus: "RESTRICTED" },
      { organizationId: organization.id, domain: "gemini.google.com", vendor: "Google", defaultStatus: "RESTRICTED" },
      { organizationId: organization.id, domain: "copilot.microsoft.com", vendor: "Microsoft", defaultStatus: "APPROVED" },
    ],
    skipDuplicates: true,
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
