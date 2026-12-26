import { PrismaClient } from "@prisma/client";

// DATABASE_URL1 is deliberately scoped to the LUMO Preview branch in Vercel.
// Prefer it for Preview deployments so migrations and app traffic never touch
// the integration-managed DATABASE_URL shared with Production.
if (process.env.VERCEL_ENV === "preview" && process.env.DATABASE_URL1) {
  process.env.DATABASE_URL = process.env.DATABASE_URL1;
}

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
