import { PrismaClient } from "@prisma/client";

// DATABASE_URL1 is deliberately scoped to the LUMO Preview branch in Vercel.
// Prefer it for Preview deployments so migrations and app traffic never touch
// the integration-managed DATABASE_URL shared with Production.
if (process.env.VERCEL_ENV === "preview") {
  const branchDatabaseUrl = process.env.DATABASE_URL1;
  if (!branchDatabaseUrl || !/^postgres(?:ql)?:\\/\\//i.test(branchDatabaseUrl)) {
    throw new Error("A valid branch-scoped DATABASE_URL1 PostgreSQL connection string is required for LUMO Preview database access.");
  }
  process.env.DATABASE_URL = branchDatabaseUrl;
}

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
