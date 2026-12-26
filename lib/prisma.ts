import { PrismaClient } from "@prisma/client";

// DATABASE_URL1 is deliberately scoped to the LUMO Preview branch in Vercel.
// Never let Preview traffic fall back to the integration-managed DATABASE_URL
// shared with Production. A missing branch URL points to a local placeholder;
// database operations then fail safely until the Preview URL is corrected.
if (process.env.VERCEL_ENV === "preview") {
  process.env.DATABASE_URL =
    process.env.DATABASE_URL1 ??
    "postgresql://lumo-preview-not-configured:invalid@127.0.0.1:5432/lumo";
}

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
