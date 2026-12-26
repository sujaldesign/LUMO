import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { prisma } from "@/lib/prisma";

if (!process.env.BETTER_AUTH_SECRET) {
  throw new Error("BETTER_AUTH_SECRET is required to initialize authentication.");
}

function getConfiguredOrigins() {
  return [
    process.env.BETTER_AUTH_URL,
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined,
    process.env.VERCEL_BRANCH_URL ? `https://${process.env.VERCEL_BRANCH_URL}` : undefined,
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : undefined,
  ].filter((value): value is string => Boolean(value));
}

function isLumoVercelOrigin(value: string) {
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      url.port === "" &&
      url.username === "" &&
      url.password === "" &&
      url.hostname.startsWith("lumo-") &&
      url.hostname.endsWith("-lohakaresujal07-2044.vercel.app")
    );
  } catch {
    return false;
  }
}

export const auth = betterAuth({
  appName: "LUMO",
  // The branch alias and unique Vercel deployment URL are different hosts.
  // Resolve each request against the allowlisted LUMO deployment namespace.
  baseURL: {
    allowedHosts: [
      "localhost:3000",
      "127.0.0.1:3000",
      ...(process.env.BETTER_AUTH_URL ? [new URL(process.env.BETTER_AUTH_URL).host] : []),
      ...(process.env.VERCEL_PROJECT_PRODUCTION_URL
        ? [process.env.VERCEL_PROJECT_PRODUCTION_URL]
        : []),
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
  // Approve the actual request Origin only when it belongs to this LUMO Vercel
  // project namespace. Also retain explicitly configured canonical/deployment URLs.
  trustedOrigins: async (request) => {
    const configured = getConfiguredOrigins();
    const requestOrigin = request?.headers.get("origin");
    if (requestOrigin && isLumoVercelOrigin(requestOrigin)) {
      configured.push(requestOrigin);
    }
    return configured;
  },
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
