import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { prisma } from "@/lib/prisma";

if (!process.env.BETTER_AUTH_SECRET) {
  throw new Error("BETTER_AUTH_SECRET is required to initialize authentication.");
}

export const auth = betterAuth({
  appName: "LUMO",
  // Resolve the public host per request so Preview deployments and the branch alias
  // use their own origin instead of inheriting the production base URL.
  baseURL: {
    allowedHosts: [
      "localhost:3000",
      "127.0.0.1:3000",
      ...(process.env.BETTER_AUTH_URL ? [new URL(process.env.BETTER_AUTH_URL).host] : []),
      ...(process.env.VERCEL_PROJECT_PRODUCTION_URL
        ? [process.env.VERCEL_PROJECT_PRODUCTION_URL]
        : []),
      // Restrict preview hosts to this LUMO Vercel project/team namespace.
      "lumo-*-lohakaresujal07-2044.vercel.app",
    ],
    protocol: process.env.NODE_ENV === "development" ? "http" : "https",
    fallback:
      process.env.BETTER_AUTH_URL ??
      (process.env.VERCEL_PROJECT_PRODUCTION_URL
        ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
        : process.env.VERCEL_URL
          ? `https://${process.env.VERCEL_URL}`
          : "http://localhost:3000"),
  },
  // Trust only the exact production and Vercel deployment origins for this project.
  trustedOrigins: [
    ...(process.env.BETTER_AUTH_URL ? [process.env.BETTER_AUTH_URL] : []),
    ...(process.env.VERCEL_URL ? [`https://${process.env.VERCEL_URL}`] : []),
    ...(process.env.VERCEL_BRANCH_URL ? [`https://${process.env.VERCEL_BRANCH_URL}`] : []),
  ],
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 10,
    maxPasswordLength: 128,
  },
  user: {
    additionalFields: {
      username: {
        type: "string",
        required: false,
        input: true,
      },
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 30,
    updateAge: 60 * 60 * 24,
    cookieCache: { enabled: true, maxAge: 5 * 60 },
  },
  plugins: [nextCookies()],
});
